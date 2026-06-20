import { prisma } from '../lib/prisma.js';

// Create booking (Customer only)
export const createBooking = async (req, res) => {
  try {
    const { serviceId, scheduledDate, notes } = req.body;
    const userId = req.user.id;
    
    // Get customer profile
    const customer = await prisma.customer.findUnique({
      where: { userId }
    });
    
    if (!customer) {
      return res.status(403).json({
        success: false,
        message: 'Only customers can create bookings'
      });
    }
    
    // Get service details
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      include: { artisan: true }
    });
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }
    
    if (!service.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Service is not available for booking'
      });
    }
    
    // Check if artisan is available
    if (!service.artisan.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Artisan is currently not available'
      });
    }

    const requestedStart = new Date(scheduledDate);
    if (Number.isNaN(requestedStart.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid scheduled date'
      });
    }

    const requestedDuration = service.duration || 60;
    const requestedEnd = new Date(requestedStart.getTime() + requestedDuration * 60 * 1000);
    const dayStart = new Date(Date.UTC(
      requestedStart.getUTCFullYear(),
      requestedStart.getUTCMonth(),
      requestedStart.getUTCDate(),
      0,
      0,
      0,
      0
    ));
    const dayEnd = new Date(Date.UTC(
      requestedStart.getUTCFullYear(),
      requestedStart.getUTCMonth(),
      requestedStart.getUTCDate() + 1,
      0,
      0,
      0,
      0
    ));

    const sameDayBookings = await prisma.booking.findMany({
      where: {
        artisanId: service.artisanId,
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

    const hasConflict = sameDayBookings.some((booking) => {
      const existingStart = booking.scheduledDate;
      const existingDuration = booking.service?.duration || 60;
      const existingEnd = new Date(existingStart.getTime() + existingDuration * 60 * 1000);

      return requestedStart < existingEnd && requestedEnd > existingStart;
    });

    if (hasConflict) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked'
      });
    }
    
    // Create booking
    const booking = await prisma.booking.create({
      data: {
        customerId: customer.id,
        serviceId: service.id,
        artisanId: service.artisanId,
        scheduledDate: requestedStart,
        notes,
        totalPrice: service.price,
        status: 'PENDING'
      },
      include: {
        service: true,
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
        }
      }
    });
    
    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: booking
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating booking',
      error: error.message
    });
  }
};

// Get my bookings (Customer)
export const getMyBookings = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;
    
    const customer = await prisma.customer.findUnique({
      where: { userId }
    });
    
    if (!customer) {
      return res.status(403).json({
        success: false,
        message: 'Customer profile not found'
      });
    }
    
    const where = { customerId: customer.id };
    if (status) where.status = status;
    
    const bookings = await prisma.booking.findMany({
      where,
      include: {
        service: true,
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
        review: true
      },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    console.error('Get my bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings',
      error: error.message
    });
  }
};

// Get artisan bookings (Artisan)
export const getArtisanBookings = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;
    
    const artisan = await prisma.artisan.findUnique({
      where: { userId }
    });
    
    if (!artisan) {
      return res.status(403).json({
        success: false,
        message: 'Artisan profile not found'
      });
    }
    
    const where = { artisanId: artisan.id };
    if (status) where.status = status;
    
    const bookings = await prisma.booking.findMany({
      where,
      include: {
        service: true,
        customer: {
          include: {
            user: {
              select: {
                email: true,
                phoneNumber: true,
                id: true
              }
            }
          }
        },
        review: true
      },
      orderBy: { scheduledDate: 'asc' }
    });
    
    res.json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    console.error('Get artisan bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings',
      error: error.message
    });
  }
};

// Get single booking details for the customer, artisan, or admin
export const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const booking = await prisma.booking.findUnique({
      where: { id },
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
        },
        review: true
      }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const canView =
      userRole === 'ADMIN' ||
      booking.customer.userId === userId ||
      booking.artisan.userId === userId;

    if (!canView) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this booking'
      });
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching booking',
      error: error.message
    });
  }
};

// Update booking status (Artisan only)
export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.id;
    
    const validStatuses = ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }
    
    const artisan = await prisma.artisan.findUnique({
      where: { userId }
    });
    
    if (!artisan) {
      return res.status(403).json({
        success: false,
        message: 'Only artisans can update booking status'
      });
    }
    
    const booking = await prisma.booking.findFirst({
      where: {
        id,
        artisanId: artisan.id
      },
      include: {
        service: true,
        customer: {
          include: {
            user: true
          }
        }
      }
    });
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found or you do not have permission'
      });
    }

    const allowedTransitions = {
      PENDING: ['CONFIRMED', 'REJECTED', 'CANCELLED'],
      CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
      IN_PROGRESS: ['COMPLETED'],
      COMPLETED: [],
      CANCELLED: [],
      REJECTED: []
    };

    if (!allowedTransitions[booking.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change booking status from ${booking.status} to ${status}`
      });
    }
    
    const updatedBooking = await prisma.booking.update({
      where: { id },
      data: { status },
      include: {
        service: true,
        customer: {
          include: {
            user: {
              select: {
                email: true,
                phoneNumber: true
              }
            }
          }
        }
      }
    });
    
    // If booking is completed, update artisan stats
    if (status === 'COMPLETED') {
      await prisma.artisan.update({
        where: { id: artisan.id },
        data: {
          completedJobs: { increment: 1 }
        }
      });
    }
    
    res.json({
      success: true,
      message: `Booking ${status.toLowerCase()} successfully`,
      data: updatedBooking
    });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating booking status',
      error: error.message
    });
  }
};

// Cancel booking (Customer only)
export const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const customer = await prisma.customer.findUnique({
      where: { userId }
    });
    
    if (!customer) {
      return res.status(403).json({
        success: false,
        message: 'Customer profile not found'
      });
    }
    
    const booking = await prisma.booking.findFirst({
      where: {
        id,
        customerId: customer.id,
        status: { in: ['PENDING', 'CONFIRMED'] }
      }
    });
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found or cannot be cancelled'
      });
    }
    
    const updatedBooking = await prisma.booking.update({
      where: { id },
      data: { status: 'CANCELLED' }
    });
    
    res.json({
      success: true,
      message: 'Booking cancelled successfully',
      data: updatedBooking
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling booking',
      error: error.message
    });
  }
};
