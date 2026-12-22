import net from 'net';
import { MongoBinary, MongoMemoryServer } from 'mongodb-memory-server-core';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import env from './config/env.js';

if (env.NODE_ENV !== 'development' || !/^mongodb:\/\/(127\.0\.0\.1|localhost):27017\//.test(env.MONGODB_URI)) {
  console.log('Using the configured external MongoDB instance.');
  process.exit(0);
}

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1000);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      resolve(false);
    });
    socket.connect(port, host);
  });
}

const alreadyRunning = await isPortOpen(27017);
const binary = { version: '7.0.24' };
if (process.argv.includes('--prepare')) {
  if (!alreadyRunning) await MongoBinary.getPath(binary);
  process.exit(0);
}
if (alreadyRunning) {
  console.log('MongoDB is already running on port 27017.');
  // Keep alive so parent concurrently process continues
  setInterval(() => {}, 1 << 30);
} else {
  console.log('Booting persistent local MongoDB instance on port 27017...');

  const dbPath = fileURLToPath(new URL('../../.local-data/mongo', import.meta.url));
  await mkdir(dbPath, { recursive: true });
  const mongod = await MongoMemoryServer.create({
    binary,
    instance: {
      port: 27017,
      dbPath, storageEngine: 'wiredTiger', ip: '127.0.0.1',
      dbName: 'que',
    },
  });

  console.log('MongoDB is LIVE and READY at:', mongod.getUri());

  const shutdown = async () => {
    console.log('Shutting down local MongoMemoryServer...');
    await mongod.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

