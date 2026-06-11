import { prisma } from '../lib/prisma.js';

// Create review (Customer only, for completed bookings)
export const createReview = async (req, res) => {
  try {
    const { bookingId, rating, comment } = req.body;
    const userId = req.user.id;
    
    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }
    
    // Get customer profile
    const customer = await prisma.customer.findUnique({
      where: { userId }
    });
    
    if (!customer) {
      return res.status(403).json({
        success: false,
        message: 'Only customers can create reviews'
      });
    }
    
    // Check if booking exists and is completed
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        customerId: customer.id,
        status: 'COMPLETED'
      },
      include: {
        review: true
      }
    });
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found or not completed'
      });
    }
    
    // Check if review already exists
    if (booking.review) {
      return res.status(400).json({
        success: false,
        message: 'Review already exists for this booking'
      });
    }
    
    // Create review
    const review = await prisma.review.create({
      data: {
        bookingId: booking.id,
        customerId: customer.id,
        artisanId: booking.artisanId,
        rating,
        comment
      },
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
    });
    
    // Update artisan average rating
    const artisanReviews = await prisma.review.aggregate({
      where: { artisanId: booking.artisanId },
      _avg: { rating: true },
      _count: true
    });
    
    await prisma.artisan.update({
      where: { id: booking.artisanId },
      data: {
        averageRating: artisanReviews._avg.rating || 0,
        totalReviews: artisanReviews._count
      }
    });
    
    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: review
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating review',
      error: error.message
    });
  }
};

// Get reviews for an artisan
export const getArtisanReviews = async (req, res) => {
  try {
    const { artisanId } = req.params;
    
    const reviews = await prisma.review.findMany({
      where: { artisanId },
      include: {
        customer: {
          include: {
            user: {
              select: {
                email: true
              }
            }
          }
        },
        booking: {
          include: {
            service: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    const stats = await prisma.review.aggregate({
      where: { artisanId },
      _avg: { rating: true },
      _count: true
    });
    
    res.json({
      success: true,
      stats: {
        averageRating: stats._avg.rating || 0,
        totalReviews: stats._count
      },
      data: reviews
    });
  } catch (error) {
    console.error('Get artisan reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews',
      error: error.message
    });
  }
};

// Update review (Customer only)
export const updateReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;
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
    
    const review = await prisma.review.findFirst({
      where: {
        id,
        customerId: customer.id
      }
    });
    
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found or you do not have permission'
      });
    }
    
    const updatedReview = await prisma.review.update({
      where: { id },
      data: {
        rating: rating || review.rating,
        comment: comment !== undefined ? comment : review.comment
      }
    });
    
    // Update artisan average rating
    const artisanReviews = await prisma.review.aggregate({
      where: { artisanId: review.artisanId },
      _avg: { rating: true },
      _count: true
    });
    
    await prisma.artisan.update({
      where: { id: review.artisanId },
      data: {
        averageRating: artisanReviews._avg.rating || 0,
        totalReviews: artisanReviews._count
      }
    });
    
    res.json({
      success: true,
      message: 'Review updated successfully',
      data: updatedReview
    });
  } catch (error) {
    console.error('Update review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating review',
      error: error.message
    });
  }
};