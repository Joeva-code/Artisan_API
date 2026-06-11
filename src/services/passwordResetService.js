import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

class PasswordResetService {
  async generateResetToken(userId) {
    // Delete any existing unused tokens for this user
    await prisma.passwordResetToken.deleteMany({
      where: {
        userId: userId,
        used: false,
      },
    });

    // Generate a random token
    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Save the token to database
    await prisma.passwordResetToken.create({
      data: {
        userId: userId,
        token: hashedToken,
        expiresAt: new Date(Date.now() + 3600000), // 1 hour
        used: false,
      },
    });

    return token;
  }

  async verifyToken(token) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const resetToken = await prisma.passwordResetToken.findFirst({
      where: {
        token: hashedToken,
        expiresAt: {
          gt: new Date(),
        },
        used: false,
      },
      include: {
        user: true,
      },
    });

    if (!resetToken) {
      throw new Error('Invalid or expired reset token');
    }

    return resetToken;
  }

  async markTokenAsUsed(tokenId) {
    await prisma.passwordResetToken.update({
      where: { id: tokenId },
      data: { used: true },
    });
  }
}

export default new PasswordResetService();