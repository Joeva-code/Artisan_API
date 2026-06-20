import express from 'express';
import { 
  register, 
  login, 
  getMe, 
  forgotPassword, 
  resetPassword, 
  changePassword,
  verifyEmail,
  resendVerificationEmail
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// Public routes
router.post('/register', validate({
  body: [
    { field: 'email', required: true, type: 'string', email: true },
    { field: 'password', required: true, type: 'string', minLength: 6 },
    { field: 'phoneNumber', type: 'string', maxLength: 30 },
    { field: 'fullName', type: 'string', maxLength: 120 },
    { field: 'role', type: 'string', enum: ['CUSTOMER', 'ARTISAN'] }
  ]
}), register);
router.post('/login', validate({
  body: [
    { field: 'email', required: true, type: 'string', email: true },
    { field: 'password', required: true, type: 'string' }
  ]
}), login);
router.post('/forgot-password', validate({
  body: [
    { field: 'email', required: true, type: 'string', email: true }
  ]
}), forgotPassword);
router.post('/reset-password', validate({
  body: [
    { field: 'token', required: true, type: 'string' },
    { field: 'newPassword', required: true, type: 'string', minLength: 6 }
  ]
}), resetPassword);
router.get('/verify-email/:token', verifyEmail);  // Email verification
router.post('/resend-verification', validate({
  body: [
    { field: 'email', required: true, type: 'string', email: true }
  ]
}), resendVerificationEmail);  // Resend verification email

// Protected routes
router.get('/me', authenticate, getMe);
router.post('/change-password', authenticate, validate({
  body: [
    { field: 'currentPassword', required: true, type: 'string' },
    { field: 'newPassword', required: true, type: 'string', minLength: 6 }
  ]
}), changePassword);

export default router;
