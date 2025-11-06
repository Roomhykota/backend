import cron from 'node-cron';
import PasswordResetService from '../services/password-reset-service.js';

const passwordResetService = new PasswordResetService();

/**
 * Clean up expired password reset tokens
 */
export async function cleanupExpiredTokens() {
  try {
    console.log('🧹 Starting expired token cleanup job...');
    
    const cleanedCount = await passwordResetService.cleanupExpiredTokens();
    
    if (cleanedCount > 0) {
      console.log(`✅ Cleaned up ${cleanedCount} expired/used password reset tokens`);
    } else {
      console.log('ℹ️ No expired tokens to clean up');
    }
  } catch (error) {
    console.error('❌ Error in expired token cleanup job:', error);
  }
}

/**
 * Schedule the cleanup job to run every hour
 */
export function scheduleTokenCleanup() {
  // Run every hour at minute 0
  cron.schedule('0 * * * *', async () => {
    await cleanupExpiredTokens();
  });
  
  console.log('⏰ Password reset token cleanup job scheduled to run every hour');
} 