import { MongoMemoryServer } from 'mongodb-memory-server';

console.log('Booting persistent local MongoDB instance on port 27017...');

const mongod = await MongoMemoryServer.create({
  instance: {
    port: 27017,
    dbName: 'que',
  },
});

console.log('MongoDB is LIVE and READY at:', mongod.getUri());

// Keep process alive indefinitely
process.on('SIGINT', async () => {
  console.log('Shutting down local MongoMemoryServer...');
  await mongod.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await mongod.stop();
  process.exit(0);
});
