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

// Create artisan profile
export const createArtisan = async (req, res) => {
  try {
    const {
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
    } = req.body;
    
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