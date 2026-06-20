import { Server } from 'socket.io';
import { prisma } from '../lib/prisma.js';
import { verifyToken } from '../utils/jwt.js';

const messageInclude = {
  sender: {
    select: {
      id: true,
      email: true,
      role: true
    }
  }
};

const getTokenFromSocket = (socket) => {
  const authToken = socket.handshake.auth?.token;
  const header = socket.handshake.headers?.authorization;

  if (authToken) return authToken;
  if (header?.startsWith('Bearer ')) return header.split(' ')[1];
  return null;
};

const isConversationParticipant = async (conversationId, userId) => {
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId
      }
    }
  });

  return Boolean(participant);
};

const requireConversationAccess = async (socket, conversationId) => {
  if (!conversationId) {
    throw new Error('Conversation ID is required');
  }

  if (socket.user.role === 'ADMIN') {
    return true;
  }

  const hasAccess = await isConversationParticipant(conversationId, socket.user.id);
  if (!hasAccess) {
    throw new Error('You do not have permission to access this conversation');
  }

  return true;
};

const emitCallback = (callback, payload) => {
  if (typeof callback === 'function') {
    callback(payload);
  }
};

export const initializeChatSocket = (server, corsOrigin = '*') => {
  const io = new Server(server, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST', 'PATCH']
    }
  });

  io.use(async (socket, next) => {
    try {
      const token = getTokenFromSocket(socket);

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = verifyToken(token);
      if (!decoded) {
        return next(new Error('Invalid or expired token'));
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true
        }
      });

      if (!user || !user.isActive) {
        return next(new Error('User is not allowed to connect'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(error);
    }
  });

  io.on('connection', async (socket) => {
    socket.join(`user:${socket.user.id}`);
    socket.emit('chat:connected', { userId: socket.user.id });
    socket.broadcast.emit('user:online', { userId: socket.user.id });

    if (socket.user.role !== 'ADMIN') {
      const participants = await prisma.conversationParticipant.findMany({
        where: { userId: socket.user.id },
        select: { conversationId: true }
      });

      participants.forEach((participant) => {
        socket.join(`conversation:${participant.conversationId}`);
      });
    }

    socket.on('conversation:join', async ({ conversationId } = {}, callback) => {
      try {
        await requireConversationAccess(socket, conversationId);
        socket.join(`conversation:${conversationId}`);
        emitCallback(callback, { success: true, conversationId });
      } catch (error) {
        emitCallback(callback, { success: false, message: error.message });
      }
    });

    socket.on('conversation:leave', ({ conversationId } = {}, callback) => {
      if (conversationId) {
        socket.leave(`conversation:${conversationId}`);
      }

      emitCallback(callback, { success: true, conversationId });
    });

    socket.on('message:send', async ({ conversationId, content, clientMessageId } = {}, callback) => {
      try {
        await requireConversationAccess(socket, conversationId);

        const trimmedContent = typeof content === 'string' ? content.trim() : '';
        if (!trimmedContent) {
          return emitCallback(callback, {
            success: false,
            message: 'Message content is required'
          });
        }

        const message = await prisma.message.create({
          data: {
            conversationId,
            senderId: socket.user.id,
            content: trimmedContent
          },
          include: messageInclude
        });

        await prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() }
        });

        const payload = {
          ...message,
          clientMessageId: clientMessageId || null
        };

        io.to(`conversation:${conversationId}`).emit('message:new', payload);
        emitCallback(callback, { success: true, data: payload });
      } catch (error) {
        emitCallback(callback, { success: false, message: error.message });
      }
    });

    socket.on('typing:start', async ({ conversationId } = {}) => {
      try {
        await requireConversationAccess(socket, conversationId);
        socket.to(`conversation:${conversationId}`).emit('typing:start', {
          conversationId,
          userId: socket.user.id
        });
      } catch {
        // Ignore unauthorized typing events.
      }
    });

    socket.on('typing:stop', async ({ conversationId } = {}) => {
      try {
        await requireConversationAccess(socket, conversationId);
        socket.to(`conversation:${conversationId}`).emit('typing:stop', {
          conversationId,
          userId: socket.user.id
        });
      } catch {
        // Ignore unauthorized typing events.
      }
    });

    socket.on('message:read', async ({ conversationId } = {}, callback) => {
      try {
        await requireConversationAccess(socket, conversationId);

        const participant = await prisma.conversationParticipant.update({
          where: {
            conversationId_userId: {
              conversationId,
              userId: socket.user.id
            }
          },
          data: {
            lastReadAt: new Date()
          }
        });

        io.to(`conversation:${conversationId}`).emit('message:read', {
          conversationId,
          userId: socket.user.id,
          lastReadAt: participant.lastReadAt
        });

        emitCallback(callback, { success: true, data: participant });
      } catch (error) {
        emitCallback(callback, { success: false, message: error.message });
      }
    });

    socket.on('disconnect', () => {
      socket.broadcast.emit('user:offline', { userId: socket.user.id });
    });
  });

  return io;
};
