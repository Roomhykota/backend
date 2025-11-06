import express from 'express';
import { signup, verifyEmail, login, userProfile, logout, changeUserPassword, sendUserPasswordResetEmail, userPasswordReset, tenantLogin, updateProfile } from '../../controllers/auth-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import { validateProfileUpdate } from '../../middlewares/profile-validation.js';
import passport from 'passport';

const router = express.Router();

/**
 * Authentication routes
 */
router.post('/signup', signup);
router.post('/verify-email', verifyEmail);
router.post('/login', login);
router.post('/tenant/login', tenantLogin);
router.post('/logout', logout);
router.post('/change-password', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), changeUserPassword);
router.post('/reset-password-link', sendUserPasswordResetEmail);
router.post('/reset-password/:token', userPasswordReset);

/**
 * User profile routes
 */
router.get('/me', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), userProfile);
router.patch('/profile', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), validateProfileUpdate, updateProfile);

export default router; 