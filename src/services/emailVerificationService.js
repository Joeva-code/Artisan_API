import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

class EmailVerificationService {
  async generateVerificationToken(userId) {
    // Delete any existing tokens for this user
    await prisma.emailVerificationToken.deleteMany({
      where: { userId: userId }
    });

    // Generate a random token
    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Save the token to database (expires in 24 hours)
    await prisma.emailVerificationToken.create({
      data: {
        userId: userId,
        token: hashedToken,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      },
    });

    return token;
  }

  async verifyEmail(token) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const verificationToken = await prisma.emailVerificationToken.findFirst({
      where: {
        token: hashedToken,
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        user: true,
      },
    });

    if (!verificationToken) {
      throw new Error('Invalid or expired verification token');
    }

    if (verificationToken.user.isVerified) {
      throw new Error('Email already verified');
    }

    // Update user as verified
    await prisma.user.update({
      where: { id: verificationToken.userId },
      data: { isVerified: true },
    });

    // Delete the verification token
    await prisma.emailVerificationToken.delete({
      where: { id: verificationToken.id },
    });

    return verificationToken.user;
  }

  async resendVerificationEmail(userId) {
    // Delete old tokens
    await prisma.emailVerificationToken.deleteMany({
      where: { userId: userId }
    });

    // Generate new token
    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    await prisma.emailVerificationToken.create({
      data: {
        userId: userId,
        token: hashedToken,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    return token;
  }
}

export default new EmailVerificationService();