import { prisma } from '../lib/prisma.js';

const conversationInclude = {
  booking: {
    include: {
      service: true,
      customer: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              phoneNumber: true
            }
          }
        }
      },
      artisan: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              phoneNumber: true
            }
          }
        }
      }
    }
  },
  participants: {
    include: {
      user: {
        select: {
          id: true,
          email: true,
          phoneNumber: true,
          role: true
        }
      }
    }
  },
  messages: {
    take: 1,
    orderBy: { createdAt: 'desc' },
    include: {
      sender: {
        select: {
          id: true,
          email: true,
          role: true
        }
      }
    }
  }
};

const messageInclude = {
  sender: {
    select: {
      id: true,
      email: true,
      role: true
    }
  }
};

const ensureConversationParticipant = async (conversationId, userId) => {
  return prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId
      }
    }
  });
};

const getBookingParticipantUserIds = (booking) => [
  booking.customer.userId,
  booking.artisan.userId
];

const userCanAccessBookingChat = (booking, user) => {
  if (user.role === 'ADMIN') return true;
  return getBookingParticipantUserIds(booking).includes(user.id);
};

export const createOrGetBookingConversation = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: 'Booking ID is required'
      });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        customer: true,
        artisan: true
      }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (!userCanAccessBookingChat(booking, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this chat'
      });
    }

    const participantUserIds = getBookingParticipantUserIds(booking);
    if (req.user.role === 'ADMIN' && !participantUserIds.includes(req.user.id)) {
      participantUserIds.push(req.user.id);
    }

    const conversation = await prisma.conversation.upsert({
      where: { bookingId },
      update: {},
      create: {
        bookingId,
        participants: {
          create: participantUserIds.map((userId) => ({ userId }))
        }
      },
      include: conversationInclude
    });

    res.status(200).json({
      success: true,
      data: conversation
    });
  } catch (error) {
    console.error('Create booking conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating conversation',
      error: error.message
    });
  }
};

export const getMyConversations = async (req, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        participants: {
          some: {
            userId: req.user.id
          }
        }
      },
      include: conversationInclude,
      orderBy: { updatedAt: 'desc' }
    });

    res.json({
      success: true,
      count: conversations.length,
      data: conversations
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching conversations',
      error: error.message
    });
  }
};

export const getConversationMessages = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 30 } = req.query;
    const take = Math.min(parseInt(limit, 10) || 30, 100);
    const skip = ((parseInt(page, 10) || 1) - 1) * take;

    const participant = await ensureConversationParticipant(id, req.user.id);
    if (!participant && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view these messages'
      });
    }

    const [messages, total] = await prisma.$transaction([
      prisma.message.findMany({
        where: { conversationId: id },
        skip,
        take,
        include: messageInclude,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.message.count({
        where: { conversationId: id }
      })
    ]);

    res.json({
      success: true,
      data: messages.reverse(),
      pagination: {
        page: parseInt(page, 10) || 1,
        limit: take,
        total,
        pages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching messages',
      error: error.message
    });
  }
};

export const markConversationAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const participant = await ensureConversationParticipant(id, req.user.id);
    if (!participant) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this conversation'
      });
    }

    const updatedParticipant = await prisma.conversationParticipant.update({
      where: {
        conversationId_userId: {
          conversationId: id,
          userId: req.user.id
        }
      },
      data: {
        lastReadAt: new Date()
      }
    });

    res.json({
      success: true,
      data: updatedParticipant
    });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking conversation as read',
      error: error.message
    });
  }
};
