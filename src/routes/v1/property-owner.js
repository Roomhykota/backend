import express from 'express';
import { deletePropertyOwner, getAllOwners, getOwner, updatePropertyOwner, updatePropertyOwnerComprehensive } from '../../controllers/property-owner-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';
import { getPropertyOwnerDashboard } from '../../controllers/dashboard-controller.js';
import { checkRole } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Property Owner routes
 */
// View_Property_Owner
router.get('/property-owners', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property-owner.read'), getAllOwners);
// View_Property_Owner
router.get('/property-owner/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property-owner.read'), getOwner);
// Edit_Property_Owner
router.patch('/property-owner/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property-owner.update'), updatePropertyOwner);
// Delete_Property_Owner
router.delete('/property-owner/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property-owner.delete'), deletePropertyOwner);
// new 
router.put('/property-owner/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property-owner.update'), updatePropertyOwnerComprehensive);
export default router;
