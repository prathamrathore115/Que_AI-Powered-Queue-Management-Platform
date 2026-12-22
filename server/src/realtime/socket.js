import { Server } from 'socket.io';
import env from '../config/env.js';
import { verifyAccessToken } from '../utils/security.js';
import User from '../models/User.js';
import { canOperate } from '../middleware/resourceAccess.js';

let io = null;
const objectId = id => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);

export function initSocket(httpServer, ensureDatabase) {
  io = new Server(httpServer, {
    addTrailingSlash: false,
    cors: { origin: env.CLIENT_ORIGIN.split(',').map(o => o.trim()), credentials: true },
    pingTimeout: 30000,
    pingInterval: 15000,
  });

  io.use(async (socket, next) => {
    const cookie = socket.handshake.headers.cookie?.match(/(?:^|;\s*)que_access_token=([^;]+)/);
    const token = cookie?.[1] || socket.handshake.auth?.token;
    const claims = token && verifyAccessToken(token);
    try {
      if (ensureDatabase) await ensureDatabase();
      if (claims?.userId && await User.exists({ _id: claims.userId, isActive: true })) {
        socket.userId = claims.userId;
        socket.expires = claims.exp * 1000;
      }
      next();
    } catch (error) {
      next(error);
    }
  });

  io.on('connection', socket => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
      const expiry = setTimeout(() => socket.disconnect(true), Math.max(0, socket.expires - Date.now()));
      socket.once('disconnect', () => clearTimeout(expiry));
    }
    socket.on('join:business', async id => {
      if (!objectId(id) || !socket.userId) return;
      try {
        const allowed = await canOperate(socket.userId, id, 'queues.operate') ||
          await canOperate(socket.userId, id, 'appointments.manage');
        if (allowed && socket.connected) socket.join(`business:${id}:ops`);
      } catch { socket.disconnect(true); }
    });
    socket.on('join:queue', id => {
      if (objectId(id)) socket.join(`queue:${id}:public`);
    });
    socket.on('join:ticket', token => {
      if (typeof token === 'string' && /^[a-f0-9]{48}$/.test(token)) socket.join(`ticket:${token}`);
    });
    socket.on('leave:room', room => {
      if (typeof room === 'string') socket.leave(room);
    });
  });
  return io;
}

export function getIO() { return io; }

export function broadcastToRoom(rooms, event, payload) {
  if (!io) return;
  for (const room of Array.isArray(rooms) ? rooms : [rooms]) {
    if (!room) continue;
    // Public screens and mixed-permission operator rooms refresh via their scoped HTTP endpoints.
    if (room.endsWith(':public') || room.endsWith(':ops')) {
      io.to(room).emit(event, { queueId: payload.queueId, status: payload.status });
    } else {
      io.to(room).emit(event, payload);
    }
  }
}
