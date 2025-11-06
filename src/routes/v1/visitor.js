import express from 'express';
import { bookNow, createVisitor, getVisitors } from '../../controllers/visitor-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Visitor routes
 */
// Add_Visitor
router.post('/visitor', createVisitor);
// View_Visitor filtered by propertyId
router.get('/visitors', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('visitor.read'), getVisitors);
router.post('/book-now', bookNow);

export default router; 