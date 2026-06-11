import express from 'express'
import { PrismaClient } from '@prisma/client'

const router = express.Router()
const prisma = new PrismaClient()

// Middleware to check admin role (you'll implement this)
const requireAdmin = async (req, res, next) => {
  // Add your admin authentication logic here
  next()
}

// Get dashboard statistics
router.get('/admin/stats', requireAdmin, async (req, res) => {
  try {
    const [totalUsers, totalArtisans, totalCustomers, totalBookings, pendingBookings, totalServices, totalReviews] = await prisma.$transaction([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'ARTISAN' } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: 'PENDING' } }),
      prisma.service.count(),
      prisma.review.count()
    ])
    
    res.json({
      success: true,
      data: {
        totalUsers,
        totalArtisans,
        totalCustomers,
        totalBookings,
        pendingBookings,
        totalServices,
        totalReviews
      }
    })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Get all users with their roles
router.get('/admin/users', requireAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        phoneNumber: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
        customer: true,
        artisan: true,
        admin: true
      },
      orderBy: { createdAt: 'desc' }
    })
    
    res.json({ success: true, data: users })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Get all audit logs
router.get('/admin/audit-logs', requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query
    
    const logs = await prisma.auditLog.findMany({
      take: parseInt(limit),
      skip: (parseInt(page) - 1) * parseInt(limit),
      include: {
        admin: {
          include: {
            user: {
              select: { email: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })
    
    const total = await prisma.auditLog.count()
    
    res.json({
      success: true,
      data: logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total
      }
    })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Update user status (activate/deactivate)
router.patch('/admin/users/:userId/toggle-status', requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params
    
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })
    
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' })
    }
    
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { isActive: !user.isActive }
    })
    
    // Create audit log
    await prisma.auditLog.create({
      data: {
        adminId: req.adminId, // Set from middleware
        action: user.isActive ? 'DEACTIVATE' : 'ACTIVATE',
        entityType: 'USER',
        entityId: userId,
        changes: { status: !user.isActive ? 'active' : 'inactive' },
        ipAddress: req.ip
      }
    })
    
    res.json({
      success: true,
      data: updatedUser,
      message: `User ${updatedUser.isActive ? 'activated' : 'deactivated'} successfully`
    })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router