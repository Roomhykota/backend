import express from 'express';
import { createAmenity, getAmenities } from '../../controllers/amenity-controller.js';
import { checkPermission } from '../../middlewares/permission-middleware.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';

const router = express.Router();

/**
 * Amenity routes
 */
// these apis are only for super_admin
router.post('/amenity', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('amenity.create'), createAmenity);
router.get('/amenities', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('amenity.read'), getAmenities);

export default router; 