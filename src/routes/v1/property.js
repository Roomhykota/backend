import express from 'express';
import {
  createProperty,
  deleteProperty,
  getProperty,
  getPropertyBySlug,
  updatePropertyInfo,
  updateStatus,
  updatePropertyImage,
  getPropertiesForWeb,
  getPropertiesForAdmin,
  getFilteredProperties,
  getPropertiesForAdminPanel,
  updatePropertyComprehensive,
} from '../../controllers/property-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Property routes
 */
// Add_Property
router.post('/property', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property.read'), createProperty);
// View_Property
router.get('/properties', getPropertiesForWeb);
router.get('/properties/filter', getFilteredProperties);
router.get('/admin/properties', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property.read'), getPropertiesForAdmin);
// View_Property
router.get('/property/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property.read'), getProperty);
// View_Property
router.get('/property-by-slug/:slug', getPropertyBySlug);
// Edit_Property
router.patch('/property-info/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property.update'), updatePropertyInfo);
// Edit_Property
router.patch('/property-images/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property.update'), updatePropertyImage);
// Edit_Property
router.patch('/property/:id/status', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property.update'), updateStatus);
// Delete_Property
router.delete('/property/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property.delete'), deleteProperty);

router.put('/property/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('property.update'), updatePropertyComprehensive);

export default router;
