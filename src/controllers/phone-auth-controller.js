// import { OTPService } from '../services/index.js';
import { Token } from '../utils/index.js';
import prisma from '../utils/database/connect.js';
import { SuccessResponse } from '../utils/common/success-response.js';
import { ErrorResponse } from '../utils/common/error-response.js';
import { StatusCodes } from 'http-status-codes';
/**
 * Send OTP to phone number
 */
// export const sendPhoneOTP = async (req, res) => {
//   try {
//     const { phone } = req.body;

//     // Validate phone number
//     if (!phone) {
//       return res.status(400).json({
//         success: false,
//         message: 'Phone number is required',
//       });
//     }

//     // Basic phone number validation (Indian format)
//     const phoneRegex = /^(\+91|91)?[6-9]\d{9}$/;
//     if (!phoneRegex.test(phone)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid phone number format. Please use Indian mobile number.',
//       });
//     }

//     // Send OTP
//     const result = await OTPService.sendOTP(phone);

//     SuccessResponse.data = result;
//     SuccessResponse.message = 'OTP sent successfully';
//     return res.status(StatusCodes.CREATED).json(SuccessResponse);
//   } catch (error) {
//     console.error('❌ Send OTP error:', error);

//     ErrorResponse.error = error;
//     return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
//   }
// };



// /**
//  * Verify OTP and login existing user
//  */
// export const verifyPhoneOTP = async (req, res) => {
//   try {
//     const { phone, otp } = req.body;

//     // Validate inputs
//     if (!phone || !otp) {
//       return res.status(400).json({
//         success: false,
//         message: 'Phone number and OTP are required',
//       });
//     }

//     // Verify OTP
//     const otpResult = await OTPService.verifyOTP(phone, otp);

//     if (!otpResult.valid) {
//       return res.status(400).json({
//         success: false,
//         message: otpResult.message,
//       });
//     }

//     // Find user by phone number
//     const user = await prisma.user.findFirst({
//       where: {
//         phone: phone,
//         status: 'ACTIVE',
//       },
//       select: {
//         id: true,
//         firstName: true,
//         lastName: true,
//         email: true,
//         phone: true,
//         dateOfBirth: true,
//         status: true,
//         isPhoneVerified: true,
//         image: {
//           select: {
//             secureUrl: true,
//           },
//         },
//         roleId: true,
//         role: {
//           select: {
//             name: true,
//             permissions: true,
//           },
//         },
//       },
//     });

//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: 'User not found with this phone number',
//       });
//     }

//     // Update phone verification status
//     if (!user.isPhoneVerified) {
//       await prisma.user.update({
//         where: { id: user.id },
//         data: {
//           isPhoneVerified: true,
//         },
//       });
//       user.isPhoneVerified = true;
//     }

//     // Generate tokens
//     const { accessToken, refreshToken, accessTokenExp, refreshTokenExp } = await Token.generateTokens(user);

//     // Set cookies based on role
//     const appType = user.role.name === 'TENANT' ? 'web' : 'admin';
//     Token.setTokensCookies(res, accessToken, refreshToken, accessTokenExp, refreshTokenExp, appType);

//     SuccessResponse.data = {
//       user,
//       accessToken,
//       refreshToken,
//       accessTokenExp,
//       refreshTokenExp,
//     };
//     SuccessResponse.message = 'Login successful';
//     return res.status(StatusCodes.CREATED).json(SuccessResponse);
//   } catch (error) {
//     console.error('❌ Verify OTP error:', error);
//     ErrorResponse.error = error;
//     return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
//   }
// };

// /**
//  * Phone signup - Create new user with phone verification
//  */
// export const phoneSignup = async (req, res) => {
//   try {
//     const { phone, otp, firstName, lastName, email, dateOfBirth } = req.body;

//     // Validate required fields
//     if (!phone || !otp || !firstName) {
//       return res.status(400).json({
//         success: false,
//         message: 'Phone number, OTP, and first name are required',
//       });
//     }

//     // Verify OTP first
//     const otpResult = await OTPService.verifyOTP(phone, otp);

//     if (!otpResult.valid) {
//       return res.status(400).json({
//         success: false,
//         message: otpResult.message,
//       });
//     }

//     // Check if user already exists
//     const existingUser = await prisma.user.findFirst({
//       where: {
//         OR: [{ phone: phone }, { email: email }],
//       },
//     });

//     if (existingUser) {
//       return res.status(400).json({
//         success: false,
//         message: 'User already exists with this phone number or email',
//       });
//     }

//     // Get tenant role
//     const tenantRole = await prisma.role.findUnique({
//       where: { name: 'TENANT' },
//     });

//     if (!tenantRole) {
//       return res.status(500).json({
//         success: false,
//         message: 'Tenant role not found',
//       });
//     }

//     // Create new user
//     const userData = {
//       firstName,
//       lastName: lastName || null,
//       email: email || null,
//       phone,
//       dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
//       isPhoneVerified: true,
//       roleId: tenantRole.id,
//       status: 'ACTIVE',
//       referralCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
//     };

//     const newUser = await prisma.user.create({
//       data: userData,
//       select: {
//         id: true,
//         firstName: true,
//         lastName: true,
//         email: true,
//         phone: true,
//         dateOfBirth: true,
//         status: true,
//         isPhoneVerified: true,
//         image: {
//           select: {
//             secureUrl: true,
//           },
//         },
//         role: {
//           select: {
//             name: true,
//             permissions: true,
//           },
//         },
//       },
//     });

//     // Generate tokens
//     const { accessToken, refreshToken, accessTokenExp, refreshTokenExp } = await Token.generateTokens(newUser);

//     // Set cookies for web app
//     Token.setTokensCookies(res, accessToken, refreshToken, accessTokenExp, refreshTokenExp, 'web');

//     console.log(`🎉 New user signed up with phone: ${phone}`);

//     SuccessResponse.data = {
//       user: newUser,
//       accessToken,
//       refreshToken,
//       accessTokenExp,
//       refreshTokenExp,
//     };
//     SuccessResponse.message = 'User created successfully';
//     return res.status(StatusCodes.CREATED).json(SuccessResponse);
//   } catch (error) {
//     console.error('❌ Phone signup error:', error);
//     ErrorResponse.error = error;
//     return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
//   }
// };


