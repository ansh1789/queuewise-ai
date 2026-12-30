const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models/User');
const { Service } = require('../models/Service');
const { isValidDateString, getTodayDateString } = require('../utils/dateUtils');

let ioInstance = null;

const parseCookieToken = (cookieHeader) => {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';');
  for (const part of cookies) {
    const [name, ...rest] = part.trim().split('=');
    if (name === 'token') {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
};

/**
 * Initializes authenticated Socket.IO server with scoped rooms:
 * - user:<userId>                       -> personal notifications & token alerts
 * - service:<serviceId>:<queueDate>     -> sanitized live queue updates (no customer PII)
 * - staff:service:<serviceId>:<date>    -> detailed staff/admin queue updates (authorized only)
 */
const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((u) => u.trim()),
      credentials: true,
    },
    pingTimeout: 30000,
    pingInterval: 15000,
  });

  io.use(async (socket, next) => {
    try {
      const authToken =
        socket.handshake.auth?.token ||
        parseCookieToken(socket.handshake.headers?.cookie);

      if (!authToken) {
        return next(new Error('Authentication required for real-time updates.'));
      }

      const decoded = jwt.verify(authToken, env.jwtSecret);
      const user = await User.findById(decoded.id).select('_id name role isActive');
      if (!user || !user.isActive) {
        return next(new Error('Unauthorized socket connection.'));
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        role: user.role,
      };
      return next();
    } catch (_err) {
      return next(new Error('Invalid or expired socket authentication token.'));
    }
  });

  io.on('connection', (socket) => {
    const userRoom = `user:${socket.user.id}`;
    socket.join(userRoom);

    socket.on('join:service', async ({ serviceId, queueDate } = {}, ack) => {
      try {
        if (!serviceId) {
          if (ack) ack({ ok: false, message: 'serviceId is required.' });
          return;
        }
        const date = queueDate && isValidDateString(queueDate) ? queueDate : getTodayDateString();
        const service = await Service.findById(serviceId).select('_id assignedStaff isActive');
        if (!service) {
          if (ack) ack({ ok: false, message: 'Service not found.' });
          return;
        }

        const publicRoom = `service:${serviceId}:${date}`;
        socket.join(publicRoom);

        let joinedStaffRoom = false;
        const isAssignedStaff =
          socket.user.role === 'STAFF' &&
          service.assignedStaff.some((id) => id.toString() === socket.user.id);

        if (socket.user.role === 'ADMIN' || isAssignedStaff) {
          socket.join(`staff:service:${serviceId}:${date}`);
          joinedStaffRoom = true;
        }

        if (ack) ack({ ok: true, room: publicRoom, staffAccess: joinedStaffRoom, queueDate: date });
      } catch (_err) {
        if (ack) ack({ ok: false, message: 'Unable to join service queue room.' });
      }
    });

    socket.on('leave:service', ({ serviceId, queueDate } = {}) => {
      if (!serviceId) return;
      const date = queueDate && isValidDateString(queueDate) ? queueDate : getTodayDateString();
      socket.leave(`service:${serviceId}:${date}`);
      socket.leave(`staff:service:${serviceId}:${date}`);
    });
  });

  ioInstance = io;
  return io;
};

const getIO = () => ioInstance;

const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};

const emitQueueUpdate = (serviceId, queueDate, publicSnapshot, staffSnapshot) => {
  if (!ioInstance || !serviceId) return;
  const publicRoom = `service:${serviceId.toString()}:${queueDate}`;
  const staffRoom = `staff:service:${serviceId.toString()}:${queueDate}`;
  ioInstance.to(publicRoom).emit('queue:updated', publicSnapshot);
  if (staffSnapshot) {
    ioInstance.to(staffRoom).emit('queue:staff-updated', staffSnapshot);
  }
};

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitQueueUpdate,
};
