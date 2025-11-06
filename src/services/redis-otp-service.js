// // import redis from '../config/redis-config.js';
// import bcrypt from 'bcrypt';

// class RedisOTPService {
//   constructor() {
//     this.OTP_EXPIRY = 300; // 5 minutes
//     this.RATE_LIMIT_WINDOW = 3600; // 1 hour
//     this.MAX_OTP_REQUESTS = 3; // Max 3 OTP requests per hour
//     this.MAX_ATTEMPTS = 5; // Max 5 attempts per OTP
//   }

//   /**
//    * Generate Redis key for OTP storage
//    */
//   getOTPKey(phone) {
//     return `otp:${phone}`;
//   }

//   /**
//    * Generate Redis key for rate limiting
//    */
//   getRateLimitKey(phone) {
//     return `rate_limit:${phone}`;
//   }

//   /**
//    * Generate secure 6-digit OTP
//    */
//   generateOTP() {
//     return Math.floor(100000 + Math.random() * 900000).toString();
//   }

//   /**
//    * Store OTP in Redis with expiration
//    */
//   async storeOTP(phone, otp) {
//     try {
//       const key = this.getOTPKey(phone);
//       const hashedOTP = await bcrypt.hash(otp, 10);
      
//       const otpData = {
//         hashedOTP,
//         createdAt: Date.now(),
//         attempts: 0
//       };

//       // Store OTP data with expiration
//       await redis.setex(key, this.OTP_EXPIRY, JSON.stringify(otpData));
      
//       console.log(`📱 OTP stored for ${phone}: ${otp}`);
//       return true;
//     } catch (error) {
//       console.error('❌ Error storing OTP:', error);
//       throw error;
//     }
//   }

//   /**
//    * Get OTP data from Redis
//    */
//   async getOTP(phone) {
//     try {
//       const key = this.getOTPKey(phone);
//       const otpData = await redis.get(key);
      
//       if (!otpData) {
//         return null;
//       }

//       return JSON.parse(otpData);
//     } catch (error) {
//       console.error('❌ Error getting OTP:', error);
//       throw error;
//     }
//   }

//   /**
//    * Verify OTP
//    */
//   async verifyOTP(phone, otp) {
//     try {
//       const otpData = await this.getOTP(phone);
//       console.log('🔍 OTP data:', otpData);
      
//       if (!otpData) {
//         return { valid: false, message: 'OTP not found or expired' };
//       }

//       // Check if max attempts reached
//       if (otpData.attempts >= this.MAX_ATTEMPTS) {
//         await this.deleteOTP(phone);
//         return { valid: false, message: 'Max attempts reached. Please request new OTP.' };
//       }

//       // Increment attempts
//       otpData.attempts += 1;
//       await this.updateOTPData(phone, otpData);

//       // Verify OTP
//       const isValid = await bcrypt.compare(otp, otpData.hashedOTP);
      
//       if (isValid) {
//         // Delete OTP after successful verification
//         await this.deleteOTP(phone);
//         return { valid: true, message: 'OTP verified successfully' };
//       } else {
//         return { valid: false, message: 'Invalid OTP' };
//       }
//     } catch (error) {
//       console.error('❌ Error verifying OTP:', error);
//       throw error;
//     }
//   }

//   /**
//    * Update OTP data (for attempts tracking)
//    */
//   async updateOTPData(phone, otpData) {
//     try {
//       const key = this.getOTPKey(phone);
//       const ttl = await redis.ttl(key);
      
//       if (ttl > 0) {
//         await redis.setex(key, ttl, JSON.stringify(otpData));
//       }
//     } catch (error) {
//       console.error('❌ Error updating OTP data:', error);
//       throw error;
//     }
//   }

//   /**
//    * Delete OTP from Redis
//    */
//   async deleteOTP(phone) {
//     try {
//       const key = this.getOTPKey(phone);
//       await redis.del(key);
//       console.log(`🗑️ OTP deleted for ${phone}`);
//     } catch (error) {
//       console.error('❌ Error deleting OTP:', error);
//       throw error;
//     }
//   }

//   /**
//    * Check rate limiting
//    */
//   async checkRateLimit(phone) {
//     try {
//       const key = this.getRateLimitKey(phone);
//       const currentCount = await redis.get(key);
      
//       if (!currentCount) {
//         // First request, set counter with expiration
//         await redis.setex(key, this.RATE_LIMIT_WINDOW, 1);
//         return { allowed: true, remaining: this.MAX_OTP_REQUESTS - 1 };
//       }

//       const count = parseInt(currentCount);
      
//       if (count >= this.MAX_OTP_REQUESTS) {
//         const ttl = await redis.ttl(key);
//         return { 
//           allowed: false, 
//           message: `Rate limit exceeded. Try again in ${Math.ceil(ttl / 60)} minutes.`,
//           remaining: 0,
//           resetIn: ttl
//         };
//       }

//       // Increment counter
//       await redis.incr(key);
//       return { allowed: true, remaining: this.MAX_OTP_REQUESTS - count - 1 };
//     } catch (error) {
//       console.error('❌ Error checking rate limit:', error);
//       throw error;
//     }
//   }

//   /**
//    * Resend OTP - Delete old and create new
//    */
//   /**
//    * Send OTP (handles both new and resend)
//    */
//   async sendOTP(phone) {
//     try {
//       // Check rate limiting
//       const rateLimit = await this.checkRateLimit(phone);
//       if (!rateLimit.allowed) {
//         throw new Error(rateLimit.message);
//       }

//       // Check if there's an existing OTP
//       const existingOTP = await this.hasActiveOTP(phone);
      
//       if (existingOTP) {
//         // Delete existing OTP before creating new one
//         await this.deleteOTP(phone);
//       }
      
//       // Generate new OTP
//       const newOTP = this.generateOTP();
      
//       // Store new OTP
//       await this.storeOTP(phone, newOTP);
      
//       const message = existingOTP ? 'OTP resent successfully' : 'OTP sent successfully';
//       console.log(`📱 ${message} to ${phone}: ${newOTP}`);
      
//       return {
//         success: true,
//         message,
//         data: {
//           phone,
//           expiresIn: this.OTP_EXPIRY,
//           remaining: rateLimit.remaining,
//           isResend: existingOTP
//         }
//       };
//     } catch (error) {
//       throw error;
//     }
//   }

//   /**
//    * Check if OTP exists and is not expired
//    */
//   async hasActiveOTP(phone) {
//     try {
//       const key = this.getOTPKey(phone);
//       const exists = await redis.exists(key);
//       return exists === 1;
//     } catch (error) {
//       console.error('❌ Error checking active OTP:', error);
//       return false;
//     }
//   }

//   /**
//    * Get OTP expiry time remaining
//    */
//   async getOTPExpiry(phone) {
//     try {
//       const key = this.getOTPKey(phone);
//       const ttl = await redis.ttl(key);
//       return ttl > 0 ? ttl : 0;
//     } catch (error) {
//       console.error('❌ Error getting OTP expiry:', error);
//       return 0;
//     }
//   }

//   /**
//    * Cleanup expired OTPs (cron job)
//    */
//   async cleanupExpiredOTPs() {
//     try {
//       const pattern = 'otp:*';
//       const keys = await redis.keys(pattern);
      
//       for (const key of keys) {
//         const ttl = await redis.ttl(key);
//         if (ttl <= 0) {
//           await redis.del(key);
//           console.log(`🧹 Cleaned up expired OTP: ${key}`);
//         }
//       }
//     } catch (error) {
//       console.error('❌ Error cleaning up expired OTPs:', error);
//     }
//   }
// }

// export default new RedisOTPService(); 