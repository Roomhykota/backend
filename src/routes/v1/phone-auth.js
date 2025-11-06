import express from 'express';
// import { sendPhoneOTP, verifyPhoneOTP, phoneSignup } from '../../controllers/phone-auth-controller.js';

const router = express.Router();

/**
 * Phone Authentication routes
 */

// // Send OTP (handles both new and resend)
// router.post('/send-otp', sendPhoneOTP);

// // Verify OTP and login
// router.post('/phone-login', verifyPhoneOTP);
// // Note: Phone signup is a bit complex since it requires additional user data like name, email, and date of birth. 
// // In the future, we could handle this by allowing login to create a user with just a phone number if one does not exist, 
// // and then prompt for name and email after login. This would let us remove the separate signup API and adjust the schema 
// // to support users created with only a phone number. From a UX perspective, we can collect the remaining user details 
// // (name, email, etc.) after login on the website.

// router.post('/phone-signup', phoneSignup);

export default router;
