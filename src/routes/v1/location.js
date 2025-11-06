import express from 'express';
import { createLocation, getCitiesForWeb, getLocations, getLocationsForWeb, updateLocation } from '../../controllers/location-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Location routes
 */
// these apis are only for super_admin
router.post('/location', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('location.create'), createLocation);
router.get('/location', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('location.read'), getLocations);
router.get('/location-web', getLocationsForWeb);
router.patch('/location', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('location.update'), updateLocation);

router.get('/cities', getCitiesForWeb);

export default router; 