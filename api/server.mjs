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
const ensureDatabase = () => connectDB(1);
const server = createServer(async (req, res) => {
  if (req.url.split('?')[0] !== '/api/v1/health') {
    try {
      await ensureDatabase();
    } catch {
      res.writeHead(503, { 'Content-Type': 'application/json', 'Retry-After': '10', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ success: false, error: { code: 'NOT_READY', message: 'Database unavailable' } }));
      return;
    }
  }
  app(req, res);
});
initSocket(server, ensureDatabase);
export default server;
