import express from 'express';
import { 
  getDashboardStats, 
  getPropertyOwnerDashboard, 
  getSuperAdminDashboard, 
  getCityManagerDashboard, 
  getAreaManagerDashboard 
} from '../../controllers/dashboard-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkRole } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Dashboard routes
 */
router.get('/dashboard', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), getDashboardStats);
router.get('/property-owner-dashboard', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkRole('PROPERTY_OWNER'), getPropertyOwnerDashboard);
router.get('/super-admin-dashboard', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkRole('SUPER_ADMIN'), getSuperAdminDashboard);
router.get('/city-manager-dashboard', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkRole('CITY_MANAGER'), getCityManagerDashboard);
router.get('/area-manager-dashboard', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkRole('AREA_MANAGER'), getAreaManagerDashboard);

export default router;
