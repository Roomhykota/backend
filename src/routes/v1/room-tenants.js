import express from 'express';
import {
  assignRoomTenants,
  getRoomTenantsByRoom,
  getRoomTenantsByTenant,
  updateRoomTenantsStatus,
  getActiveRoomTenantsByRoom,
  getRoomTenantsByProperty,
  unassignRoomTenants,
  getCompletedRoomTenantsByTenant,
} from '../../controllers/room-tenants-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();



// Create a tenant room assignment
router.post('/tenant-assign', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant-room.create'), assignRoomTenants);
router.patch('/tenant-unassign', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant-room.create'), unassignRoomTenants);

// Get tenant room assignments by room -> Gets all tenant assignments (past and present) for a room
router.get('/room/:roomId/tenant-rooms', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant-room.read'), getRoomTenantsByRoom);

// Get active tenant room assignments by room
router.get('/room/:roomId/active-tenant-rooms', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant-room.read'), getActiveRoomTenantsByRoom);

// Get tenant room assignments by tenant
router.get('/tenant/:tenantId/tenant-rooms', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant-room.read'), getRoomTenantsByTenant);

// Get completed room tenant assignments by tenant (past stays)
router.get('/tenant/:tenantId/completed-stays', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant-room.read'), getCompletedRoomTenantsByTenant);

// Update tenant room status or unassign tenant
router.patch('/room-tenant/:id/status', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant-room.update'), updateRoomTenantsStatus);

// Tenant Room routes
router.get('/properties/:propertyId/tenant-rooms', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('tenant-room.read'), getRoomTenantsByProperty);

export default router;
