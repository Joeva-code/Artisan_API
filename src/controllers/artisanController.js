import { prisma } from '../lib/prisma.js';

// Get all artisans
export const getAllArtisans = async (req, res) => {
  try {
    const artisans = await prisma.artisan.findMany({
      include: {
        user: {
          select: {
            email: true,
            phoneNumber: true,
            isVerified: true
          }
        }
      }
    });
    
    res.status(200).json({
      success: true,
      count: artisans.length,
      data: artisans
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching artisans',
      error: error.message
    });
  }
};

// Get single artisan by ID
export const getArtisanById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const artisan = await prisma.artisan.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            email: true,
            phoneNumber: true,
            isVerified: true
          }
        }
      }
    });
    
    if (!artisan) {
      return res.status(404).json({
        success: false,
        message: 'Artisan not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: artisan
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching artisan',
      error: error.message
    });
  }
};

// Get artisan availability for a specific date
export const getArtisanAvailability = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, serviceId } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Date query parameter is required'
      });
    }

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!datePattern.test(date)) {
      return res.status(400).json({
        success: false,
        message: 'Date must be in YYYY-MM-DD format'
      });
    }

    const artisan = await prisma.artisan.findUnique({
      where: { id },
      include: {
        services: {
          where: serviceId ? { id: serviceId, isActive: true } : { isActive: true }
        }
      }
    });

    if (!artisan) {
      return res.status(404).json({
        success: false,
        message: 'Artisan not found'
      });
    }

    if (serviceId && artisan.services.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Active service not found for this artisan'
      });
    }

    const serviceDuration = artisan.services[0]?.duration || 60;
    const openingHour = 9;
    const closingHour = 17;
    const [year, month, day] = date.split('-').map(Number);
    const dayStart = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    const dayEnd = new Date(Date.UTC(year, month - 1, day + 1, 0, 0, 0, 0));

    const bookings = await prisma.booking.findMany({
      where: {
        artisanId: id,
        scheduledDate: {
          gte: dayStart,
          lt: dayEnd
        },
        status: {
          in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS']
        }
      },
      include: {
        service: {
          select: {
            duration: true
          }
        }
      }
    });

    const busyWindows = bookings.map((booking) => {
      const start = booking.scheduledDate;
      const duration = booking.service?.duration || 60;
      const end = new Date(start.getTime() + duration * 60 * 1000);

      return { start, end };
    });

    const slots = [];

    for (let hour = openingHour; hour < closingHour; hour += 1) {
      const slotStart = new Date(Date.UTC(year, month - 1, day, hour, 0, 0, 0));
      const slotEnd = new Date(slotStart.getTime() + serviceDuration * 60 * 1000);
      const closesAt = new Date(Date.UTC(year, month - 1, day, closingHour, 0, 0, 0));

      if (slotEnd > closesAt) continue;

      const isBusy = busyWindows.some(({ start, end }) => slotStart < end && slotEnd > start);
      if (!isBusy) {
        slots.push(`${String(hour).padStart(2, '0')}:00`);
      }
    }

    res.status(200).json({
      success: true,
      data: {
        artisanId: artisan.id,
        date,
        available: artisan.isAvailable && slots.length > 0,
        serviceId: serviceId || null,
        serviceDuration,
        slots: artisan.isAvailable ? slots : []
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching artisan availability',
      error: error.message
    });
  }
};

// Create artisan profile
export const createArtisan = async (req, res) => {
  try {
    const {
      businessName,
      businessLogo,
      description,
      yearsOfExperience,
      address,
      city,
      state,
      locationLat,
      locationLng
    } = req.body;
    const userId = req.user.id;
    
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const artisan = await prisma.artisan.create({
      data: {
        userId,
        businessName,
        businessLogo,
        description,
        yearsOfExperience,
        address,
        city,
        state,
        locationLat,
        locationLng
      },
      include: {
        user: {
          select: {
            email: true,
            phoneNumber: true
          }
        }
      }
    });
    
    res.status(201).json({
      success: true,
      message: 'Artisan profile created successfully',
      data: artisan
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating artisan profile',
      error: error.message
    });
  }
};

// Update artisan profile (with ownership check)
export const updateArtisan = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      businessName,
      businessLogo,
      description,
      yearsOfExperience,
      isAvailable,
      address,
      city,
      state,
      locationLat,
      locationLng
    } = req.body;
    
    const requestingUserId = req.user?.id;
    const requestingUserRole = req.user?.role;
    
    const existingArtisan = await prisma.artisan.findUnique({
      where: { id }
    });
    
    if (!existingArtisan) {
      return res.status(404).json({
        success: false,
        message: 'Artisan not found'
      });
    }
    
    if (requestingUserId && existingArtisan.userId !== requestingUserId && requestingUserRole !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only update your own artisan profile.'
      });
    }
    
    const artisan = await prisma.artisan.update({
      where: { id },
      data: {
        businessName,
        businessLogo,
        description,
        yearsOfExperience,
        isAvailable,
        address,
        city,
        state,
        locationLat,
        locationLng
      }
    });
    
    res.status(200).json({
      success: true,
      message: 'Artisan profile updated successfully',
      data: artisan
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating artisan profile',
      error: error.message
    });
  }
};

// Delete artisan profile (with ownership check)
export const deleteArtisan = async (req, res) => {
  try {
    const { id } = req.params;
    const requestingUserId = req.user?.id;
    const requestingUserRole = req.user?.role;
    
    const existingArtisan = await prisma.artisan.findUnique({
      where: { id }
    });
    
    if (!existingArtisan) {
      return res.status(404).json({
        success: false,
        message: 'Artisan not found'
      });
    }
    
    if (requestingUserId && existingArtisan.userId !== requestingUserId && requestingUserRole !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only delete your own artisan profile.'
      });
    }
    
    await prisma.artisan.delete({
      where: { id }
    });
    
    res.status(200).json({
      success: true,
      message: 'Artisan profile deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting artisan profile',
      error: error.message
    });
  }
};

// Search artisans
export const searchArtisans = async (req, res) => {
  try {
    const { city, state, search } = req.query;
    
    let whereCondition = {};
    
    if (city) {
      whereCondition.city = { contains: city, mode: 'insensitive' };
    }
    
    if (state) {
      whereCondition.state = { contains: state, mode: 'insensitive' };
    }
    
    if (search) {
      whereCondition.OR = [
        { businessName: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }
    
    const artisans = await prisma.artisan.findMany({
      where: whereCondition,
      include: {
        user: {
          select: {
            email: true,
            phoneNumber: true
          }
        }
      }
    });
    
    res.status(200).json({
      success: true,
      count: artisans.length,
      data: artisans
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error searching artisans',
      error: error.message
    });
  }
};
