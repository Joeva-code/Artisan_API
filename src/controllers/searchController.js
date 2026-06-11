import { prisma } from '../lib/prisma.js';

// Search artisans and services
export const search = async (req, res) => {
  try {
    const { 
      query, 
      category, 
      city, 
      state, 
      minRating,
      maxPrice,
      type = 'all' 
    } = req.query;
    
    const results = {};
    
    // Search services
    if (type === 'all' || type === 'services') {
      const serviceWhere = {};
      
      if (query) {
        serviceWhere.OR = [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } }
        ];
      }
      
      if (category) serviceWhere.category = category;
      if (maxPrice) serviceWhere.price = { lte: parseFloat(maxPrice) };
      
      results.services = await prisma.service.findMany({
        where: serviceWhere,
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
        take: 20
      });
    }
    
    // Search artisans
    if (type === 'all' || type === 'artisans') {
      const artisanWhere = {};
      
      if (query) {
        artisanWhere.OR = [
          { businessName: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { city: { contains: query, mode: 'insensitive' } },
          { state: { contains: query, mode: 'insensitive' } }
        ];
      }
      
      if (city) artisanWhere.city = { contains: city, mode: 'insensitive' };
      if (state) artisanWhere.state = { contains: state, mode: 'insensitive' };
      if (minRating) artisanWhere.averageRating = { gte: parseFloat(minRating) };
      
      results.artisans = await prisma.artisan.findMany({
        where: artisanWhere,
        include: {
          user: {
            select: {
              email: true,
              phoneNumber: true
            }
          },
          services: {
            where: { isActive: true },
            take: 5
          }
        },
        orderBy: { averageRating: 'desc' },
        take: 20
      });
    }
    
    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      success: false,
      message: 'Error performing search',
      error: error.message
    });
  }
};

// Get categories
export const getCategories = async (req, res) => {
  try {
    const categories = await prisma.service.groupBy({
      by: ['category'],
      _count: {
        category: true
      }
    });
    
    res.json({
      success: true,
      data: categories.map(c => ({
        name: c.category,
        count: c._count.category
      }))
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories',
      error: error.message
    });
  }
};