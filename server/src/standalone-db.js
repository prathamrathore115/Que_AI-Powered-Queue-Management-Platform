import net from 'net';
import { MongoMemoryServer } from 'mongodb-memory-server';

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
if (alreadyRunning) {
  console.log('MongoDB is already running on port 27017.');
  // Keep alive so parent concurrently process continues
  setInterval(() => {}, 1 << 30);
} else {
  console.log('Booting persistent local MongoDB instance on port 27017...');

  const mongod = await MongoMemoryServer.create({
    instance: {
      port: 27017,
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

