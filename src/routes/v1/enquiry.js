import express from 'express';
import { createEnquiry, getEnquiries } from '../../controllers/enquiry-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Enquiry routes
 */
// Add_Enquiry
router.post('/enquiry', createEnquiry);
// View_Enquiry
router.get('/enquiries', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('enquiry.read'), getEnquiries);  

export default router; 