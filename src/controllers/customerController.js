import { prisma } from '../lib/prisma.js';

// Get all customers
export const getAllCustomers = async (req, res) => {
  try {
    const customers = await prisma.customer.findMany({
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
      count: customers.length,
      data: customers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching customers',
      error: error.message
    });
  }
};

// Get single customer by ID
export const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const customer = await prisma.customer.findUnique({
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
    
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: customer
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching customer',
      error: error.message
    });
  }
};

// Create customer profile
export const createCustomer = async (req, res) => {
  try {
    const { userId, fullName, avatar, address, city, state, country } = req.body;
    
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const customer = await prisma.customer.create({
      data: {
        userId,
        fullName,
        avatar,
        address,
        city,
        state,
        country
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
      message: 'Customer profile created successfully',
      data: customer
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating customer profile',
      error: error.message
    });
  }
};

// Update customer profile (with ownership check)
export const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, avatar, address, city, state, country } = req.body;
    const requestingUserId = req.user?.id;
    const requestingUserRole = req.user?.role;
    
    const existingCustomer = await prisma.customer.findUnique({
      where: { id }
    });
    
    if (!existingCustomer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }
    
    if (requestingUserId && existingCustomer.userId !== requestingUserId && requestingUserRole !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only update your own customer profile.'
      });
    }
    
    const customer = await prisma.customer.update({
      where: { id },
      data: {
        fullName,
        avatar,
        address,
        city,
        state,
        country
      }
    });
    
    res.status(200).json({
      success: true,
      message: 'Customer profile updated successfully',
      data: customer
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating customer profile',
      error: error.message
    });
  }
};

// Delete customer profile (with ownership check)
export const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const requestingUserId = req.user?.id;
    const requestingUserRole = req.user?.role;
    
    const existingCustomer = await prisma.customer.findUnique({
      where: { id }
    });
    
    if (!existingCustomer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }
    
    if (requestingUserId && existingCustomer.userId !== requestingUserId && requestingUserRole !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only delete your own customer profile.'
      });
    }
    
    await prisma.customer.delete({
      where: { id }
    });
    
    res.status(200).json({
      success: true,
      message: 'Customer profile deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting customer profile',
      error: error.message
    });
  }
};