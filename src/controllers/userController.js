import { prisma } from '../lib/prisma.js';
import { hashPassword } from '../utils/password.js';

// Get all users
export const getAllUsers = async (req, res) => {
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
        updatedAt: true
      }
    });
    
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
      error: error.message
    });
  }
};

// Get single user by ID (with ownership check)
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const requestingUserId = req.user?.id;
    const requestingUserRole = req.user?.role;
    
    // Check if user is requesting their own data or is admin
    if (requestingUserId && requestingUserId !== id && requestingUserRole !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own profile.'
      });
    }
    
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        customer: true,
        artisan: true
      }
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Remove password from response
    const { password, ...userWithoutPassword } = user;
    
    res.status(200).json({
      success: true,
      data: userWithoutPassword
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user',
      error: error.message
    });
  }
};

// Create a new user
export const createUser = async (req, res) => {
  try {
    const { email, password, phoneNumber, role } = req.body;
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }
    
    // Hash the password
    const hashedPassword = await hashPassword(password);
    
    // Create new user
    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        phoneNumber,
        role: role || 'CUSTOMER',
        isActive: true,
        isVerified: false
      },
      select: {
        id: true,
        email: true,
        phoneNumber: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true
      }
    });
    
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: newUser
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating user',
      error: error.message
    });
  }
};

// Update user (with ownership check)
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, phoneNumber, isActive, isVerified } = req.body;
    const requestingUserId = req.user.id;
    const requestingUserRole = req.user.role;
    
    // Check if user is updating their own data or is admin
    if (requestingUserId !== id && requestingUserRole !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only update your own profile.'
      });
    }
    
    const user = await prisma.user.update({
      where: { id },
      data: {
        email,
        phoneNumber,
        isActive,
        isVerified
      },
      select: {
        id: true,
        email: true,
        phoneNumber: true,
        role: true,
        isActive: true,
        isVerified: true,
        updatedAt: true
      }
    });
    
    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating user',
      error: error.message
    });
  }
};

// Delete user
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.user.delete({
      where: { id }
    });
    
    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting user',
      error: error.message
    });
  }
};