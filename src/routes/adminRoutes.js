import express from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const router = express.Router();
const prisma = new PrismaClient();

// Middleware to verify admin access
const verifyAdmin = async (req, res, next) => {
  try {
    // For now, we'll use a header (you can replace with JWT later)
    const adminEmail = req.headers['x-admin-email'] || req.body.adminEmail;
    
    if (!adminEmail) {
      return res.status(401).json({ 
        success: false, 
        message: "Admin email required. Please provide x-admin-email header." 
      });
    }
    
    const user = await prisma.user.findUnique({
      where: { email: adminEmail },
      include: { admin: true }
    });
    
    if (!user || user.role !== 'ADMIN') {
      return res.status(403).json({ 
        success: false, 
        message: "Access denied. Admin privileges required." 
      });
    }
    
    req.admin = user;
    req.adminId = user.admin.id;
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== DASHBOARD STATISTICS ====================
router.get("/stats", verifyAdmin, async (req, res) => {
  try {
    const [
      totalUsers,
      totalArtisans,
      totalCustomers,
      totalAdmins,
      activeUsers,
      totalBookings,
      pendingBookings,
      completedBookings,
      cancelledBookings,
      inProgressBookings,
      totalServices,
      activeServices,
      totalReviews,
      averageRating,
      totalRevenue
    ] = await prisma.$transaction([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'ARTISAN' } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.user.count({ where: { isActive: true } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: 'PENDING' } }),
      prisma.booking.count({ where: { status: 'COMPLETED' } }),
      prisma.booking.count({ where: { status: 'CANCELLED' } }),
      prisma.booking.count({ where: { status: 'IN_PROGRESS' } }),
      prisma.service.count(),
      prisma.service.count({ where: { isActive: true } }),
      prisma.review.count(),
      prisma.review.aggregate({
        _avg: { rating: true }
      }),
      prisma.booking.aggregate({
        _sum: { totalPrice: true },
        where: { status: 'COMPLETED' }
      })
    ]);
    
    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          artisans: totalArtisans,
          customers: totalCustomers,
          admins: totalAdmins,
          active: activeUsers
        },
        bookings: {
          total: totalBookings,
          pending: pendingBookings,
          completed: completedBookings,
          cancelled: cancelledBookings,
          inProgress: inProgressBookings
        },
        services: {
          total: totalServices,
          active: activeServices
        },
        reviews: {
          total: totalReviews,
          averageRating: averageRating._avg.rating || 0
        },
        revenue: totalRevenue._sum.totalPrice || 0
      }
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== USER MANAGEMENT ====================
// Get all users with filters
router.get("/users", verifyAdmin, async (req, res) => {
  try {
    const { role, isActive, page = 1, limit = 20, search } = req.query;
    
    const where = {};
    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { phoneNumber: { contains: search } }
      ];
    }
    
    const users = await prisma.user.findMany({
      where,
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
      include: {
        customer: true,
        artisan: {
          include: {
            services: {
              take: 3
            }
          }
        },
        admin: true
      },
      orderBy: { createdAt: 'desc' }
    });
    
    const total = await prisma.user.count({ where });
    
    res.json({
      success: true,
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Users error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get single user details
router.get("/users/:id", verifyAdmin, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        customer: true,
        artisan: {
          include: {
            services: true,
            reviews: {
              include: {
                customer: {
                  include: {
                    user: true
                  }
                }
              }
            },
            bookings: {
              take: 10,
              orderBy: { createdAt: 'desc' }
            }
          }
        },
        admin: true
      }
    });
    
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    
    res.json({ success: true, data: user });
  } catch (error) {
    console.error('User detail error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update user status (activate/deactivate)
router.patch("/users/:id/toggle-status", verifyAdmin, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id }
    });
    
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    
    const updatedUser = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: !user.isActive }
    });
    
    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId: req.adminId,
        action: user.isActive ? 'DEACTIVATE' : 'ACTIVATE',
        entityType: 'USER',
        entityId: user.id,
        changes: { 
          previousStatus: user.isActive,
          newStatus: !user.isActive,
          userEmail: user.email
        },
        ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown'
      }
    });
    
    res.json({
      success: true,
      message: `User ${updatedUser.isActive ? 'activated' : 'deactivated'} successfully`,
      data: updatedUser
    });
  } catch (error) {
    console.error('Toggle status error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete user
router.delete("/users/:id", verifyAdmin, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        customer: true,
        artisan: true,
        admin: true
      }
    });
    
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    
    if (user.role === 'ADMIN') {
      return res.status(403).json({ success: false, message: "Cannot delete admin users" });
    }
    
    await prisma.user.delete({
      where: { id: req.params.id }
    });
    
    await prisma.auditLog.create({
      data: {
        adminId: req.adminId,
        action: 'DELETE',
        entityType: 'USER',
        entityId: user.id,
        changes: { 
          email: user.email, 
          role: user.role,
          phoneNumber: user.phoneNumber
        },
        ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown'
      }
    });
    
    res.json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== SERVICE MANAGEMENT ====================
// Get all services
router.get("/services", verifyAdmin, async (req, res) => {
  try {
    const { category, isActive, page = 1, limit = 20 } = req.query;
    
    const where = {};
    if (category) where.category = category;
    if (isActive !== undefined) where.isActive = isActive === 'true';
    
    const services = await prisma.service.findMany({
      where,
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
      include: {
        artisan: {
          include: {
            user: {
              select: {
                email: true,
                phoneNumber: true
              }
            }
          }
        },
        bookings: {
          take: 5,
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    const total = await prisma.service.count({ where });
    
    res.json({
      success: true,
      data: services,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Services error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update service status
router.patch("/services/:id/toggle-status", verifyAdmin, async (req, res) => {
  try {
    const service = await prisma.service.findUnique({
      where: { id: req.params.id },
      include: {
        artisan: {
          include: {
            user: true
          }
        }
      }
    });
    
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }
    
    const updatedService = await prisma.service.update({
      where: { id: req.params.id },
      data: { isActive: !service.isActive }
    });
    
    await prisma.auditLog.create({
      data: {
        adminId: req.adminId,
        action: service.isActive ? 'DEACTIVATE' : 'ACTIVATE',
        entityType: 'SERVICE',
        entityId: service.id,
        changes: { 
          title: service.title, 
          status: !service.isActive,
          artisan: service.artisan.businessName
        },
        ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown'
      }
    });
    
    res.json({
      success: true,
      message: `Service ${updatedService.isActive ? 'activated' : 'deactivated'} successfully`,
      data: updatedService
    });
  } catch (error) {
    console.error('Toggle service error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== BOOKING MANAGEMENT ====================
// Get all bookings
router.get("/bookings", verifyAdmin, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    
    const where = {};
    if (status) where.status = status;
    
    const bookings = await prisma.booking.findMany({
      where,
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
      include: {
        customer: {
          include: {
            user: {
              select: {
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
                email: true,
                phoneNumber: true
              }
            }
          }
        },
        service: true,
        review: true
      },
      orderBy: { createdAt: 'desc' }
    });
    
    const total = await prisma.booking.count({ where });
    
    res.json({
      success: true,
      data: bookings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Bookings error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update booking status
router.patch("/bookings/:id/status", verifyAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED'];
    
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` 
      });
    }
    
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
      include: {
        customer: { include: { user: true } },
        artisan: { include: { user: true } },
        service: true
      }
    });
    
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }
    
    const updatedBooking = await prisma.booking.update({
      where: { id: req.params.id },
      data: { status },
      include: {
        customer: { include: { user: true } },
        artisan: { include: { user: true } },
        service: true
      }
    });
    
    await prisma.auditLog.create({
      data: {
        adminId: req.adminId,
        action: 'UPDATE_STATUS',
        entityType: 'BOOKING',
        entityId: booking.id,
        changes: { 
          oldStatus: booking.status,
          newStatus: status,
          service: booking.service.title,
          customer: booking.customer.user.email
        },
        ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown'
      }
    });
    
    res.json({ 
      success: true, 
      message: `Booking status updated to ${status}`,
      data: updatedBooking 
    });
  } catch (error) {
    console.error('Update booking error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== AUDIT LOGS ====================
router.get("/audit-logs", verifyAdmin, async (req, res) => {
  try {
    const { entityType, action, page = 1, limit = 50 } = req.query;
    
    const where = {};
    if (entityType) where.entityType = entityType;
    if (action) where.action = action;
    
    const logs = await prisma.auditLog.findMany({
      where,
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
      include: {
        admin: {
          include: {
            user: {
              select: { 
                email: true,
                phoneNumber: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    const total = await prisma.auditLog.count({ where });
    
    res.json({
      success: true,
      data: logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Audit logs error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get audit log summary (grouped by action)
router.get("/audit-logs/summary", verifyAdmin, async (req, res) => {
  try {
    const actions = await prisma.auditLog.groupBy({
      by: ['action', 'entityType'],
      _count: {
        action: true
      },
      orderBy: {
        _count: {
          action: 'desc'
        }
      }
    });
    
    res.json({
      success: true,
      data: actions
    });
  } catch (error) {
    console.error('Audit summary error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== ARTISAN VERIFICATION ====================
router.patch("/artisans/:id/verify", verifyAdmin, async (req, res) => {
  try {
    const artisan = await prisma.artisan.findUnique({
      where: { id: req.params.id },
      include: { 
        user: true,
        services: true
      }
    });
    
    if (!artisan) {
      return res.status(404).json({ success: false, message: "Artisan not found" });
    }
    
    if (artisan.isVerified) {
      return res.status(400).json({ success: false, message: "Artisan is already verified" });
    }
    
    const updatedArtisan = await prisma.artisan.update({
      where: { id: req.params.id },
      data: { isVerified: true },
      include: { user: true }
    });
    
    await prisma.auditLog.create({
      data: {
        adminId: req.adminId,
        action: 'VERIFY',
        entityType: 'ARTISAN',
        entityId: artisan.id,
        changes: { 
          businessName: artisan.businessName,
          email: artisan.user.email,
          verified: true,
          servicesCount: artisan.services.length
        },
        ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown'
      }
    });
    
    res.json({ 
      success: true, 
      message: "Artisan verified successfully", 
      data: updatedArtisan 
    });
  } catch (error) {
    console.error('Verify artisan error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all artisans (for admin management)
router.get("/artisans", verifyAdmin, async (req, res) => {
  try {
    const { isVerified, isAvailable, page = 1, limit = 20 } = req.query;
    
    const where = {};
    if (isVerified !== undefined) where.isVerified = isVerified === 'true';
    if (isAvailable !== undefined) where.isAvailable = isAvailable === 'true';
    
    const artisans = await prisma.artisan.findMany({
      where,
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
      include: {
        user: {
          select: {
            email: true,
            phoneNumber: true,
            isActive: true
          }
        },
        services: {
          take: 5
        },
        bookings: {
          where: {
            status: 'COMPLETED'
          },
          take: 10
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    const total = await prisma.artisan.count({ where });
    
    res.json({
      success: true,
      data: artisans,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Artisans list error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;