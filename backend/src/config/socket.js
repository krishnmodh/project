const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('./env');

let io = null;

/**
 * Initializes Socket.IO with JWT authentication so connected users only join
 * their own user room and role room.
 */
function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_ORIGINS,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      return next(new Error('Authentication required for real-time notifications'));
    }

    try {
      const payload = jwt.verify(token, env.JWT_SECRET);
      socket.user = { id: payload.sub, role: payload.role };
      return next();
    } catch (_err) {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.user?.id) {
      socket.join(`user:${socket.user.id}`);
      socket.join(`role:${socket.user.role}`);
    }
  });

  return io;
}

/**
 * Emits a real-time event to a specific user room if Socket.IO is initialized.
 */
function emitToUser(userId, eventName, payload) {
  if (!io || !userId) return;
  io.to(`user:${String(userId)}`).emit(eventName, payload);
}

function getIO() {
  return io;
}

module.exports = {
  initSocket,
  emitToUser,
  getIO,
};
