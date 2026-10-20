import http from 'http';
import app from './app.js';
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/database.js';
import { logger } from './utils/logger.js';
import { initSocket } from './realtime/socket.js';

const PORT = env.PORT;

async function startServer() {
  try {
    // Connect to MongoDB
    await connectDB();

    // Create HTTP & WebSocket server
    const httpServer = http.createServer(app);
    initSocket(httpServer);

    httpServer.listen(PORT, () => {
      logger.info(`🚀 Que API & Real-Time server running`, {
        port: PORT,
        environment: env.NODE_ENV,
        url: `http://localhost:${PORT}`,
      });
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`${signal} received, shutting down gracefully...`);
      httpServer.close(async () => {
        await disconnectDB();
        logger.info('Server shut down');
        process.exit(0);
      });

      // Force close after 10s
      setTimeout(() => {
        logger.error('Forcing shutdown after timeout');
        process.exit(1);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled rejection', { error: String(reason) });
    });

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception', { error: error.message, stack: error.stack });
      process.exit(1);
    });
  } catch (error) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
}

startServer();
