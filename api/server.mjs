import { createServer } from 'node:http';

// Set defaults before the application validates its environment.
process.env.NODE_ENV ??= 'production';
process.env.ML_SERVICE_URL ??= 'embedded';
process.env.TRUST_PROXY_HOPS ??= '1';
process.env.RATE_LIMIT_MAX ??= '1200';
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
if (host) process.env.CLIENT_ORIGIN ??= 'https://' + host;

const { default: app } = await import('../server/src/app.js');
const { connectDB } = await import('../server/src/config/database.js');
const { initSocket } = await import('../server/src/realtime/socket.js');

// One connection pool per warm function instance. Vercel opens the listener.
await connectDB(2);
const server = createServer(app);
initSocket(server);
export default server;
