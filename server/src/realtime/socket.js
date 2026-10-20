import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { logger } from '../utils/logger.js';

let io = null;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
      methods: ['GET', 'POST'],
    },
    pingTimeout: 30000,
    pingInterval: 15000,
  });

  // Authentication handshake middleware
  io.use((socket, next) => {
    try {
      // 1. Try to extract JWT from handshake auth, query, or cookie
      let token = socket.handshake.auth?.token || socket.handshake.query?.token;

      if (!token && socket.handshake.headers?.cookie) {
        const cookies = socket.handshake.headers.cookie.split(';');
        for (const cookie of cookies) {
          const [name, val] = cookie.trim().split('=');
          if (name === 'que_access_token') {
            token = val;
            break;
          }
        }
      }

      if (token) {
        try {
          const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
          socket.userId = decoded.userId || decoded.sub;
          socket.userRole = decoded.role;
        } catch {
          // Token invalid/expired — continue as guest
        }
      }

      // 2. Extract tracker token for guest trackers
      const trackerToken =
        socket.handshake.auth?.trackerToken || socket.handshake.query?.trackerToken;
      if (trackerToken) {
        socket.trackerToken = trackerToken;
      }

      next();
    } catch (err) {
      next(err);
    }
  });

  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.id}`, {
      userId: socket.userId || 'guest',
      trackerToken: socket.trackerToken || 'none',
    });

    // Auto-join personal user room if authenticated
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    // Auto-join ticket room if tracker token provided
    if (socket.trackerToken) {
      socket.join(`ticket:${socket.trackerToken}`);
    }

    // ── Client room subscriptions ──

    // Staff Operator Console room
    socket.on('join:business', (businessId) => {
      if (businessId) {
        socket.join(`business:${businessId}:ops`);
        logger.debug(`Socket ${socket.id} joined business:${businessId}:ops`);
      }
    });

    // Public TV Display & Queue room
    socket.on('join:queue', (queueId) => {
      if (queueId) {
        socket.join(`queue:${queueId}:public`);
        logger.debug(`Socket ${socket.id} joined queue:${queueId}:public`);
      }
    });

    // Customer Ticket tracker room
    socket.on('join:ticket', (tokenOrId) => {
      if (tokenOrId) {
        socket.join(`ticket:${tokenOrId}`);
        logger.debug(`Socket ${socket.id} joined ticket:${tokenOrId}`);
      }
    });

    // Room leave
    socket.on('leave:room', (roomName) => {
      if (roomName) {
        socket.leave(roomName);
        logger.debug(`Socket ${socket.id} left room ${roomName}`);
      }
    });

    socket.on('disconnect', (reason) => {
      logger.debug(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
}

export function getIO() {
  return io;
}

/**
 * Emit event to one or more room names safely
 */
export function broadcastToRoom(rooms, event, payload) {
  if (!io) return;
  const roomList = Array.isArray(rooms) ? rooms : [rooms];
  for (const r of roomList) {
    if (r) {
      io.to(r).emit(event, payload);
    }
  }
}
