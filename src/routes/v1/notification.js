import express from 'express';
import { getFilteredNotifications } from '../../controllers/notification-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';

const router = express.Router();

/**
 * @route GET /api/v1/notifications
 * @desc Get filtered notifications by type (QUOTE_REQUEST) and userId with pagination
 * @access Private (requires authentication)
 * @query {string} userId - User ID to filter notifications
 * @query {number} page - Page number for pagination (default: 1)
 * @query {number} limit - Number of items per page (default: 10)
 */
router.get('/noti', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), getFilteredNotifications);

export default router;
