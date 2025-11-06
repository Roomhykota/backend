import cron from 'node-cron';
import { OTPService } from '../services/index.js';

/**
 * OTP Cleanup Job
 * Runs every 10 minutes to clean up expired OTPs
 */
const otpCleanupJob = cron.schedule('*/10 * * * *', async () => {
  try {
    console.log('🧹 Running OTP cleanup job...');
    await OTPService.cleanupExpiredOTPs();
    console.log('✅ OTP cleanup job completed');
  } catch (error) {
    console.error('❌ OTP cleanup job failed:', error);
  }
}, {
  scheduled: false // Don't start automatically
});

export default otpCleanupJob; 