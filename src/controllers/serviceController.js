import { prisma } from '../lib/prisma.js';

// Get all services with filters
export const getServices = async (req, res) => {
  try {
    const { category, city, state, minPrice, maxPrice, search } = req.query;
    
    const where = {};
    
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }
    
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }
    
    const services = await prisma.service.findMany({
      where,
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
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json({
      success: true,
      count: services.length,
      data: services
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

// Get single service by ID
export const getServiceById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const service = await prisma.service.findUnique({
      where: { id },
      include: {
        artisan: {
          include: {
            user: {
              select: {
                email: true,
                phoneNumber: true
              }
            },
            reviews: {
              include: {
                customer: {
                  include: {
                    user: {
                      select: {
                        email: true
                      }
                    }
                  }
                }
              },
              orderBy: { createdAt: 'desc' }
            }
          }
        },
        bookings: {
          where: { status: 'COMPLETED' }
        }
      }
    });
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }
    
    res.json({
      success: true,
      data: service
    });
  } catch (error) {
    console.error('Get service error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service',
      error: error.message
    });
  }
};

// Create service (Artisan only)
export const createService = async (req, res) => {
  try {
    const { title, description, price, duration, category } = req.body;
    const userId = req.user.id;
    
    // Get artisan profile
    const artisan = await prisma.artisan.findUnique({
      where: { userId }
    });
    
    if (!artisan) {
      return res.status(403).json({
        success: false,
        message: 'Only artisans can create services'
      });
    }
    
    const service = await prisma.service.create({
      data: {
        artisanId: artisan.id,
        title,
        description,
        price: parseFloat(price),
        duration: duration ? parseInt(duration) : null,
        category,
        isActive: true
      }
    });
    
    res.status(201).json({
      success: true,
      message: 'Service created successfully',
      data: service
    });
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating service',
      error: error.message
    });
  }
};

// Update service (Artisan only)
export const updateService = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, price, duration, category, isActive } = req.body;
    const userId = req.user.id;
    
    // Get artisan profile
    const artisan = await prisma.artisan.findUnique({
      where: { userId }
    });
    
    if (!artisan) {
      return res.status(403).json({
        success: false,
        message: 'Only artisans can update services'
      });
    }
    
    // Check if service belongs to artisan
    const service = await prisma.service.findFirst({
      where: {
        id,
        artisanId: artisan.id
      }
    });
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or you do not have permission'
      });
    }
    
    const updatedService = await prisma.service.update({
      where: { id },
      data: {
        title: title || service.title,
        description: description !== undefined ? description : service.description,
        price: price ? parseFloat(price) : service.price,
        duration: duration ? parseInt(duration) : service.duration,
        category: category || service.category,
        isActive: isActive !== undefined ? isActive : service.isActive
      }
    });
    
    res.json({
      success: true,
      message: 'Service updated successfully',
      data: updatedService
    });
  } catch (error) {
    console.error('Update service error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating service',
      error: error.message
    });
  }
};

// Delete service (Artisan only)
export const deleteService = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    // Get artisan profile
    const artisan = await prisma.artisan.findUnique({
      where: { userId }
    });
    
    if (!artisan) {
      return res.status(403).json({
        success: false,
        message: 'Only artisans can delete services'
      });
    }
    
    // Check if service belongs to artisan
    const service = await prisma.service.findFirst({
      where: {
        id,
        artisanId: artisan.id
      },
      include: {
        bookings: {
          where: {
            status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] }
          }
        }
      }
    });
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or you do not have permission'
      });
    }
    
    if (service.bookings.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete service with active bookings'
      });
    }
    
    await prisma.service.delete({
      where: { id }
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

// Get artisan's services
export const getMyServices = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const artisan = await prisma.artisan.findUnique({
      where: { userId },
      include: {
        services: {
          include: {
            bookings: {
              include: {
                customer: {
                  include: {
                    user: {
                      select: {
                        email: true
                      }
                    }
                  }
                }
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });
    
    if (!artisan) {
      return res.status(403).json({
        success: false,
        message: 'Only artisans can access this endpoint'
      });
    }
    
    res.json({
      success: true,
      count: artisan.services.length,
      data: artisan.services
    });
  } catch (error) {
    console.error('Get my services error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching services',
      error: error.message
    });
  }
};