import { prisma } from '../lib/prisma.js';

export const requireAdmin = async (req, res, next) => {
  try {
    const admin = await prisma.admin.findUnique({
      where: { userId: req.user.id },
      include: {
        user: true
      }
    });
    
    if (!admin || admin.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }
    
    req.admin = admin.user;
    req.adminId = admin.id;
    req.user.admin = admin;
    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying admin privileges'
    });
  }
};

export const requirePermission = (permission) => {
  return async (req, res, next) => {
    try {
      const admin = await prisma.admin.findUnique({
        where: { userId: req.user.id }
      });
      
      if (!admin || !admin.permissions.includes(permission)) {
        return res.status(403).json({
          success: false,
          message: `Permission denied. Requires ${permission} permission.`
        });
      }
      
      next();
    } catch (error) {
      console.error('Permission middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'Error verifying permissions'
      });
    }
  };
};
