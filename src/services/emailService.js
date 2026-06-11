import nodemailer from 'nodemailer';
import { config } from 'dotenv';

config();

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendPasswordResetEmail(email, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
    
    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Artisan Platform'}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Password Reset Request',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2>Password Reset Request</h2>
          <p>Click the link below to reset your password:</p>
          <a href="${resetUrl}" style="display: inline-block; padding: 10px 20px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a>
          <p>This link expires in 1 hour.</p>
          <p>If you didn't request this, please ignore this email.</p>
        </div>
      `,
      text: `Reset your password: ${resetUrl}\n\nThis link expires in 1 hour.`
    };

    await this.transporter.sendMail(mailOptions);
  }

  async sendPasswordResetSuccessEmail(email) {
    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Artisan Platform'}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Password Changed Successfully',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2>Password Changed Successfully</h2>
          <p>Your password has been changed successfully.</p>
        </div>
      `,
      text: 'Your password has been changed successfully.'
    };

    await this.transporter.sendMail(mailOptions);
  }

  
  async sendVerificationEmail(email, verificationToken, username) {
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
    
    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Artisan Platform'}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Verify Your Email Address',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333;">Welcome to ${process.env.APP_NAME || 'Artisan Platform'}!</h2>
          <p>Hello ${username},</p>
          <p>Thank you for registering! Please verify your email address by clicking the button below:</p>
          <a href="${verificationUrl}" style="display: inline-block; padding: 12px 24px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0;">Verify Email Address</a>
          <p>Or copy this link: <a href="${verificationUrl}">${verificationUrl}</a></p>
          <p><strong>This link expires in 24 hours.</strong></p>
          <p>If you didn't create an account, please ignore this email.</p>
          <hr style="margin: 20px 0;">
          <p style="color: #666; font-size: 12px;">Best regards,<br>${process.env.APP_NAME} Team</p>
        </div>
      `,
      text: `
        Welcome to ${process.env.APP_NAME}!
        
        Hello ${username},
        
        Thank you for registering! Please verify your email address by clicking this link:
        ${verificationUrl}
        
        This link expires in 24 hours.
        
        If you didn't create an account, please ignore this email.
        
        Best regards,
        ${process.env.APP_NAME} Team
      `
    };

    await this.transporter.sendMail(mailOptions);
  }

  async sendVerificationSuccessEmail(email, username) {
    const mailOptions = {
      from: `"${process.env.APP_NAME || 'Artisan Platform'}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Email Verified Successfully',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #4CAF50;">Email Verified Successfully! 🎉</h2>
          <p>Hello ${username},</p>
          <p>Your email has been verified successfully. You can now:</p>
          <ul>
            <li>Access all platform features</li>
            <li>Post service requests (as customer)</li>
            <li>Offer your services (as artisan)</li>
            <li>Receive notifications</li>
          </ul>
          <p>Click here to login: <a href="${process.env.FRONTEND_URL}/login" style="color: #4CAF50;">Login to your account</a></p>
          <hr style="margin: 20px 0;">
          <p style="color: #666; font-size: 12px;">Best regards,<br>${process.env.APP_NAME} Team</p>
        </div>
      `,
      text: `
        Email Verified Successfully!
        
        Hello ${username},
        
        Your email has been verified successfully. You can now access all platform features.
        
        Login here: ${process.env.FRONTEND_URL}/login
        
        Best regards,
        ${process.env.APP_NAME} Team
      `
    };

    await this.transporter.sendMail(mailOptions);
  }
}

export default new EmailService();