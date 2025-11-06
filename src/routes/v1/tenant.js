import express from 'express';
import { createTenant, deleteTenant, getAllTenants, getAllTenantRecords, getTenant, getTenantRecord, updateTenant } from '../../controllers/tenant-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Tenant routes
 */
// Add_Tenant
router.post('/tenant', createTenant);
// View_Registered_Tenants (users with TENANT role)
router.get('/tenants', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant.read'), getAllTenants);
// View_Tenant_Records (RoomTenants)
router.get('/tenant-records', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant.read'), getAllTenantRecords);
router.get('/tenant-records/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant.read'), getTenantRecord);
// View_Tenant (legacy - redirects to registered tenants)
// router.get('/tenants', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant.read'), getAllTenants);
// View_Tenant
router.get('/tenant/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant.read'), getTenant);
// Edit_Tenant
router.patch('/tenant/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }),  updateTenant);
// Delete_Tenant
// router.delete('/tenant/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant.delete'), deleteTenant);

export default router; 

// property owner create a tenant basically they can assign them into thier teanat list after tenant has paid the amount 