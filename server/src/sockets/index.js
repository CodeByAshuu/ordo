import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import Queue from '../models/Queue.js';
import User from '../models/User.js';

let ioInstance = null;

export function getIO() {
  return ioInstance;
}

export function emitQueueEvent(queueId, eventName, payload = {}) {
  if (!ioInstance || !queueId) return;
  ioInstance.to(`queue:${queueId}`).emit(eventName, {
    queueId: queueId.toString(),
    timestamp: new Date().toISOString(),
    ...payload,
  });
}

export function initializeSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const authToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.split(' ')[1]
          : null);

      if (!authToken || !env.jwtSecret) {
        return next(new Error('Unauthorized: Authentication token required'));
      }

      const decoded = jwt.verify(authToken, env.jwtSecret);
      const user = await User.findById(decoded.id);
      if (!user || !user.isActive) {
        return next(new Error('Unauthorized: User inactive or not found'));
      }

      socket.user = user.toSafeObject();
      next();
    } catch {
      next(new Error('Unauthorized: Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('queue:join-room', async (queueId, ack) => {
      try {
        if (!mongoose.Types.ObjectId.isValid(queueId)) {
          return ack?.({ ok: false, message: 'Invalid queue ID' });
        }

        const queue = await Queue.findById(queueId).select('assignedStaff');
        if (!queue) {
          return ack?.({ ok: false, message: 'Queue not found' });
        }

        if (socket.user.role === 'staff') {
          const isAssigned = queue.assignedStaff.some((id) => id.toString() === socket.user.id);
          if (!isAssigned) {
            return ack?.({ ok: false, message: 'Forbidden: Not assigned to this queue' });
          }
        }

        const room = `queue:${queueId}`;
        await socket.join(room);
        ack?.({ ok: true, room });
      } catch {
        ack?.({ ok: false, message: 'Failed to join queue room' });
      }
    });

    socket.on('queue:leave-room', (queueId) => {
      if (queueId) {
        socket.leave(`queue:${queueId}`);
      }
    });
  });

  ioInstance = io;
  return io;
}
