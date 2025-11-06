import crypto from 'crypto';
import prisma from '../utils/database/connect.js';
import { sendEmail } from '../utils/Email/email.js';
import { ServerConfig } from '../config/index.js';
import bcrypt from 'bcrypt';

/**
 * Service for handling password reset operations
 */
class PasswordResetService {
  /**
   * Generate a secure random token for password reset
   * @returns {string} Generated token
   */
  generateSecureToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Create a password reset token for a user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Created token object
   */
  async createPasswordResetToken(userId) {
    try {
      // Delete any existing unused tokens for this user
      await prisma.passwordResetToken.deleteMany({
        where: {
          userId,
          used: false,
        },
      });

      // Generate new secure token
      const token = this.generateSecureToken();

      // Create token record in database
      const passwordResetToken = await prisma.passwordResetToken.create({
        data: {
          token,
          userId,
        },
      });

      return passwordResetToken;
    } catch (error) {
      console.error('Error creating password reset token:', error);
      throw new Error('Failed to create password reset token');
    }
  }

  /**
   * Send password reset email to user
   * @param {string} email - User's email address
   * @param {string} firstName - User's first name
   * @param {string} token - Reset token
   * @returns {Promise<Object>} Email send result
   */
  async sendPasswordResetEmail(email, firstName, token) {
    try {
      const resetLink = `${ServerConfig.FRONTEND_HOST_WEB}/reset-password?token=${token}`;
      
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Password Reset Request</h2>
          <p>Hello ${firstName},</p>
          <p>We received a request to reset your password. Click the button below to reset it:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" 
               style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Reset Password
            </a>
          </div>
          <p>If you didn't request this password reset, please ignore this email.</p>
          <p>This link will expire in 15 minutes for security reasons.</p>
          <p>Best regards,<br>The Roomhy Team</p>
        </div>
      `;

      const result = await sendEmail(email, 'Password Reset Request - Roomhy', emailHtml);
      return result;
    } catch (error) {
      console.error('Error sending password reset email:', error);
      throw new Error('Failed to send password reset email');
    }
  }

  /**
   * Verify a password reset token
   * @param {string} token - Token to verify
   * @returns {Promise<Object>} Token verification result
   */
  async verifyPasswordResetToken(token) {
    try {
      const passwordResetToken = await prisma.passwordResetToken.findUnique({
        where: { token },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
            },
          },
        },
      });

      if (!passwordResetToken) {
        throw new Error('Invalid or expired token');
      }

      if (passwordResetToken.used) {
        throw new Error('Token has already been used');
      }

      if (passwordResetToken.expiresAt < new Date()) {
        // Mark expired token as used
        await prisma.passwordResetToken.update({
          where: { id: passwordResetToken.id },
          data: { used: true },
        });
        throw new Error('Token has expired');
      }

      return passwordResetToken;
    } catch (error) {
      console.error('Error verifying password reset token:', error);
      throw error;
    }
  }

  /**
   * Reset user password using token
   * @param {string} token - Valid reset token
   * @param {string} newPassword - New password
   * @returns {Promise<Object>} Password reset result
   */
  async resetPassword(token, newPassword) {
    try {
      // Verify token
      const passwordResetToken = await this.verifyPasswordResetToken(token);

      // Hash new password
      const salt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync(newPassword, salt);

      // Update user password
      await prisma.user.update({
        where: { id: passwordResetToken.userId },
        data: { password: hashedPassword },
      });

      // Mark token as used
      await prisma.passwordResetToken.update({
        where: { id: passwordResetToken.id },
        data: { used: true },
      });

      return {
        success: true,
        message: 'Password reset successfully',
        user: passwordResetToken.user,
      };
    } catch (error) {
      console.error('Error resetting password:', error);
      throw error;
    }
  }

  /**
   * Clean up expired tokens (can be run as a scheduled job)
   * @returns {Promise<number>} Number of tokens cleaned up
   */
  async cleanupExpiredTokens() {
    try {
      const result = await prisma.passwordResetToken.deleteMany({
        where: {
          OR: [
            { expiresAt: { lt: new Date() } },
            { used: true },
          ],
        },
      });

      return result.count;
    } catch (error) {
      console.error('Error cleaning up expired tokens:', error);
      throw error;
    }
  }
}

export default PasswordResetService; 