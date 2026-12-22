import mongoose from 'mongoose';
import env from './env.js';
import { logger } from '../utils/logger.js';

let isConnected = false;
let pending;

export function connectDB(retries = 5, delay = 1500) {
  if (isConnected) return Promise.resolve();
  pending ??= openConnection(retries, delay).finally(() => { pending = undefined; });
  return pending;
}

mongoose.set('strictQuery', true);

mongoose.connection.on('connected', () => {
  isConnected = true;
  logger.info('MongoDB connected');
});

mongoose.connection.on('error', (err) => {
  logger.error('MongoDB connection error', { name: err.name, code: err.code || err.cause?.code });
});

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  logger.warn('MongoDB disconnected');
});

async function openConnection(retries, delay) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await mongoose.connect(env.MONGODB_URI, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      return;
    } catch (error) {
      if (attempt === retries) {
        logger.error('Failed to connect to MongoDB after retries', { name: error.name, code: error.code || error.cause?.code });
        throw error;
      }
      logger.warn(`Waiting for MongoDB to be ready (attempt ${attempt}/${retries})...`);
      await new Promise((res) => setTimeout(res, delay));
    }
  }
}

export async function disconnectDB() {
  if (!isConnected) return;
  await mongoose.disconnect();
  isConnected = false;
  logger.info('MongoDB disconnected gracefully');
}

export function getConnectionStatus() {
  return {
    isConnected,
    readyState: mongoose.connection.readyState,
    host: mongoose.connection.host,
    name: mongoose.connection.name,
  };
}
