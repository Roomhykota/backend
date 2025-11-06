import express from 'express';
import { createQuoteRequest, respondToQuoteRequest } from '../../controllers/quote-request-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Quote request routes
 */
router.post('/quote-request', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), createQuoteRequest);
router.post('/quote-request/respond', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('quote-request.update'), respondToQuoteRequest);

export default router; 