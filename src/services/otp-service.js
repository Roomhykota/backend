// import redisOTPService from './redis-otp-service.js';

// class OTPService {
//   /**
//    * Send OTP (handles both new and resend)
//    */
//   async sendOTP(phone, type = 'LOGIN') {
//     try {
//       // Use the unified sendOTP method from Redis service
//       const result = await redisOTPService.sendOTP(phone, type);
//       return result;
//     } catch (error) {
//       throw error;
//     }
//   }

//   /**
//    * Verify OTP
//    */
//   async verifyOTP(phone, otp, type = 'LOGIN') {
//     try {
//       const result = await redisOTPService.verifyOTP(phone, otp, type);
//       return result;
//     } catch (error) {
//       throw error;
//     }
//   }





//   /**
//    * Cleanup expired OTPs
//    */
//   async cleanupExpiredOTPs() {
//     try {
//       await redisOTPService.cleanupExpiredOTPs();
//       return {
//         success: true,
//         message: 'Expired OTPs cleaned up successfully'
//       };
//     } catch (error) {
//       throw error;
//     }
//   }
// }

// export default new OTPService(); 