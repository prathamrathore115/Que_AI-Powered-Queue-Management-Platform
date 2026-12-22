import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';

const db = await MongoMemoryServer.create({ binary: { version: '7.0.24' } });
try {
  Object.assign(process.env, {
    NODE_ENV: 'development', EMAIL_TRANSPORT: 'console', MONGODB_URI: db.getUri('smoke'),
    ACCESS_TOKEN_SECRET: randomBytes(32).toString('hex'), REFRESH_TOKEN_SECRET: randomBytes(32).toString('hex'),
    CSRF_SECRET: randomBytes(32).toString('hex'),
  });
  const { default: app } = await import('../api/server.mjs');
  const { io } = createRequire(new URL('../client/package.json', import.meta.url))('socket.io-client');
  const { once } = await import('node:events');
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  await request(app).get('/api/v1/health').expect(200);
  await request(app).get('/api/v1/ready').expect(200);
  const socket = io('http://127.0.0.1:' + app.address().port, {
    transports: ['websocket'], reconnection: false, addTrailingSlash: false,
  });
  try {
    await new Promise((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
    });
  } finally {
    socket.disconnect();
  }
  await Promise.all(mongoose.modelNames().map(name => mongoose.model(name).init()));
  if (process.env.SERVE_CLIENT === 'true') {
    await request(app).get('/app/tickets').expect('Content-Type', /html/).expect(200);
    await request(app).get('/register-sw.js').expect('Content-Type', /javascript/).expect(200);
    await request(app).get('/api/v1/missing').expect(404);
  }
  const agent = request.agent(app);
  await agent.get('/api/v1/ready').expect(200);
  const csrf = (await agent.get('/api/v1/auth/csrf')).body.data.csrfToken;
  agent.set('X-CSRF-Token', csrf);
  const login = {email:'smoke@example.invalid', password:randomBytes(16).toString('hex') + 'A1'};
  await agent.post('/api/v1/auth/register').send({...login, fullName:'Smoke Test'}).expect(201);
  await agent.post('/api/v1/auth/login').send(login).expect(200);
  await agent.post('/api/v1/auth/refresh').send({}).expect(200);
  const user = (await agent.get('/api/v1/users/me').expect(200)).body.data;
  const business = await mongoose.model('Business').create({
    ownerId:user.id, name:'Smoke', slug:'smoke', category:'other', contactEmail:login.email,
    phone:'1234567890', address:{street:'Test Road',city:'Test'}, status:'active', timezone:'Asia/Kolkata',
    openingHours:Array.from({length:7},(_,dayOfWeek)=>({dayOfWeek,open:'09:00',close:'17:00',isClosed:false})),
  });
  const businessId = business.id;
  const service = await mongoose.model('Service').create({businessId, name:'Test', durationMinutes:30});
  const queue = await mongoose.model('Queue').create({businessId,name:'Test',prefix:'T',status:'open'});
  await agent.get('/api/v1/discovery/businesses/'+businessId).expect(200);
  const ticket = (await agent.post('/api/v1/queues/'+queue.id+'/join').send({customerName:'Test'}).expect(201)).body.data;
  await agent.get('/api/v1/queue-entries/tracker/'+ticket.trackerToken).expect(200);
  await agent.patch('/api/v1/queue-entries/'+ticket.id+'/transition').send({action:'serve'}).expect(403);
  await mongoose.model('BusinessMembership').create({businessId, userId:user.id, role:'owner'});
  await agent.post('/api/v1/queues/'+queue.id+'/call-next').send({}).expect(200);
  await agent.patch('/api/v1/queue-entries/'+ticket.id+'/transition').send({action:'serve'}).expect(200);
  await agent.patch('/api/v1/queue-entries/'+ticket.id+'/transition').send({action:'complete'}).expect(200);
  await mongoose.model('BusinessMembership').updateOne({businessId, userId:user.id}, {status:'revoked'});
  const date = new Date(Date.now()+86400000*3).toISOString().slice(0,10);
  const availability = await agent.get('/api/v1/businesses/'+businessId+'/appointments/availability')
    .query({date, serviceId:service.id}).expect(200);
  const startTime = availability.body.data.slots[0].startTime;
  assert.equal(startTime, date+'T03:30:00.000Z');
  const slot = {businessId, serviceId:service.id, startTime};
  const hold = (await agent.post('/api/v1/appointments/hold').send(slot).expect(200)).body.data;
  await agent.post('/api/v1/appointments/hold').send(slot).expect(409);
  const booking = {...slot, customerName:'Test',customerEmail:login.email,customerPhone:'1234567890'};
  await agent.post('/api/v1/appointments/book').send(booking).expect(409);
  const appointment = (await agent.post('/api/v1/appointments/book').send({...booking,holdToken:hold.holdToken}).expect(201)).body.data;
  assert.equal(appointment.userId,user.id);
  await agent.patch('/api/v1/appointments/'+appointment.id+'/transition').send({action:'complete'}).expect(403);
  await agent.get('/api/v1/appointments/'+appointment.id+'/ics').expect(200);
  await agent.get('/api/v1/appointments/my-bookings').expect(200);
  const other = request.agent(app);
  other.set('X-CSRF-Token', (await other.get('/api/v1/auth/csrf')).body.data.csrfToken);
  const second = {...login, email:'other@example.invalid'};
  await other.post('/api/v1/auth/register').send({...second,fullName:'Other Account'}).expect(201);
  await other.post('/api/v1/auth/login').send(second).expect(200);
  await other.patch('/api/v1/appointments/'+appointment.id+'/cancel').send({}).expect(403);
  await other.get('/api/v1/appointments/'+appointment.id+'/ics').expect(403);
  await agent.patch('/api/v1/appointments/'+appointment.id+'/cancel').send({}).expect(200);
  console.log('MongoDB API smoke test passed');
} finally {
  const { getIO } = await import('./src/realtime/socket.js');
  await getIO()?.close();
  await mongoose.disconnect();
  await db.stop();
}
