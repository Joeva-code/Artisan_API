import { prisma } from '../lib/prisma.js';

// ==================== DASHBOARD STATISTICS ====================

export const getDashboardStats = async (req, res) => {
  try {
    // Check if user is admin
    const admin = await prisma.admin.findUnique({
      where: { userId: req.user.id }
    });
    
    if (!admin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin only.'
      });
    }
    
    // Get all statistics in parallel
    const [
      totalUsers,
      totalArtisans,
      totalCustomers,
      totalServices,
      totalBookings,
      completedBookings,
      pendingBookings,
      totalReviews,
      averageRating,
      recentBookings,
      recentUsers
    ] = await Promise.all([
      prisma.user.count(),
      prisma.artisan.count(),
      prisma.customer.count(),
      prisma.service.count(),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: 'COMPLETED' } }),
      prisma.booking.count({ where: { status: 'PENDING' } }),
      prisma.review.count(),
      prisma.review.aggregate({ _avg: { rating: true } }),
      prisma.booking.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { include: { user: true } },
          artisan: { include: { user: true } },
          service: true
        }
      }),
      prisma.user.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: true,
          artisan: true
        }
      })
    ]);
    
    // Calculate revenue
    const completedBookingsList = await prisma.booking.findMany({
      where: { status: 'COMPLETED' },
      select: { totalPrice: true }
    });
    const totalRevenue = completedBookingsList.reduce((sum, booking) => sum + booking.totalPrice, 0);
    
    // Get monthly bookings for chart
    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      
      const count = await prisma.booking.count({
        where: {
          createdAt: {
            gte: monthStart,
            lte: monthEnd
          }
        }
      });
      
      last6Months.push({
        month: date.toLocaleString('default', { month: 'short' }),
        year: date.getFullYear(),
        bookings: count
      });
    }
    
    res.json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalArtisans,
          totalCustomers,
          totalServices,
          totalBookings,
          completedBookings,
          pendingBookings,
          totalRevenue,
          averageRating: averageRating._avg.rating || 0,
          totalReviews
        },
        charts: {
          monthlyBookings: last6Months
        },
        recentActivity: {
          recentBookings,
          recentUsers
        }
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard stats',
      error: error.message
    });
  }
};

// ==================== USER MANAGEMENT ====================

export const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, role, isVerified, search } = req.query;
    const skip = (page - 1) * limit;
    
    const where = {};
    if (role) where.role = role;
    if (isVerified !== undefined) where.isVerified = isVerified === 'true';
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { phoneNumber: { contains: search, mode: 'insensitive' } }
      ];
    }
    
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          customer: true,
          artisan: true
        }
      }),
      prisma.user.count({ where })
    ]);
    
    res.json({
      success: true,
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
      error: error.message
    });
  }
};

export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        customer: true,
        artisan: {
          include: {
            services: true,
            bookings: true,
            reviews: true
          }
        },
        passwordResetTokens: true
      }
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user',
      error: error.message
    });
  }
};

export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive, isVerified, role } = req.body;
    
    const user = await prisma.user.update({
      where: { id },
      data: {
        isActive: isActive !== undefined ? isActive : undefined,
        isVerified: isVerified !== undefined ? isVerified : undefined,
        role: role || undefined
      },
      include: {
        customer: true,
        artisan: true
      }
    });
    
    // Log admin action
    await prisma.auditLog.create({
      data: {
        adminId: req.user.admin.id,
        action: 'UPDATE',
        entityType: 'USER',
        entityId: id,
        changes: { isActive, isVerified, role }
      }
    });
    
    res.json({
      success: true,
      message: 'User updated successfully',
      data: user
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating user',
      error: error.message
    });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await prisma.user.delete({
      where: { id }
    });
    
    await prisma.auditLog.create({
      data: {
        adminId: req.user.admin.id,
        action: 'DELETE',
        entityType: 'USER',
        entityId: id
      }
    });
    
    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting user',
      error: error.message
    });
  }
};

// ==================== SERVICE MANAGEMENT ====================

export const getAllServices = async (req, res) => {
  try {
    const { page = 1, limit = 20, category, isActive } = req.query;
    const skip = (page - 1) * limit;
    
    const where = {};
    if (category) where.category = category;
    if (isActive !== undefined) where.isActive = isActive === 'true';
    
    const [services, total] = await Promise.all([
      prisma.service.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          artisan: {
            include: {
              user: true
            }
          },
          bookings: {
            take: 5,
            orderBy: { createdAt: 'desc' }
          }
        }
      }),
      prisma.service.count({ where })
    ]);
    
    res.json({
      success: true,
      data: services,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching services',
      error: error.message
    });
  }
};

export const deleteService = async (req, res) => {
  try {
    const { id } = req.params;
    
    const service = await prisma.service.delete({
      where: { id }
    });
    
    await prisma.auditLog.create({
      data: {
        adminId: req.user.admin.id,
        action: 'DELETE',
        entityType: 'SERVICE',
        entityId: id
      }
    });
    
    res.json({
      success: true,
      message: 'Service deleted successfully'
    });
  } catch (error) {
    console.error('Delete service error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting service',
      error: error.message
    });
  }
};

// ==================== BOOKING MANAGEMENT ====================

export const getAllBookings = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const skip = (page - 1) * limit;
    
    const where = {};
    if (status) where.status = status;
    
    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            include: { user: true }
          },
          artisan: {
            include: { user: true }
          },
          service: true,
          review: true
        }
      }),
      prisma.booking.count({ where })
    ]);
    
    res.json({
      success: true,
      data: bookings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings',
      error: error.message
    });
  }
};

export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const booking = await prisma.booking.update({
      where: { id },
      data: { status },
      include: {
        customer: { include: { user: true } },
        artisan: { include: { user: true } },
        service: true
      }
    });
    
    await prisma.auditLog.create({
      data: {
        adminId: req.user.admin.id,
        action: 'UPDATE',
        entityType: 'BOOKING',
        entityId: id,
        changes: { status }
      }
    });
    
    res.json({
      success: true,
      message: 'Booking status updated',
      data: booking
    });
  } catch (error) {
    console.error('Update booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating booking',
      error: error.message
    });
  }
};

// ==================== ANALYTICS ====================

export const getAnalytics = async (req, res) => {
  try {
    // Get date range (last 30 days by default)
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    // Daily bookings
    const dailyBookings = await prisma.$queryRaw`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count,
        SUM(total_price) as revenue
      FROM bookings
      WHERE created_at >= ${startDate}
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `;
    
    // Top artisans by bookings
    const topArtisans = await prisma.booking.groupBy({
      by: ['artisanId'],
      _count: { id: true },
      _sum: { totalPrice: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10
    });
    
    // Populate artisan details
    const topArtisansWithDetails = await Promise.all(
      topArtisans.map(async (item) => {
        const artisan = await prisma.artisan.findUnique({
          where: { id: item.artisanId },
          include: { user: true }
        });
        return {
          artisan,
          totalBookings: item._count.id,
          totalRevenue: item._sum.totalPrice
        };
      })
    );
    
    // Popular categories
    const popularCategories = await prisma.service.groupBy({
      by: ['category'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } }
    });
    
    res.json({
      success: true,
      data: {
        dailyBookings,
        topArtisans: topArtisansWithDetails,
        popularCategories
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching analytics',
      error: error.message
    });
  }
};

// ==================== AUDIT LOGS ====================

export const getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, entityType } = req.query;
    const skip = (page - 1) * limit;
    
    const where = {};
    if (entityType) where.entityType = entityType;
    
    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          admin: {
            include: {
              user: true
            }
          }
        }
      }),
      prisma.auditLog.count({ where })
    ]);
    
    res.json({
      success: true,
      data: logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching audit logs',
      error: error.message
    });
  }
};