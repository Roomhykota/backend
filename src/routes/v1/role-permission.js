import express from 'express';
import { createRole, assignRole, updatePermissionBasedOnRole, getAllRoles, getRole, deleteRole, getAllPermissions } from '../../controllers/role-permission-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();


// Role management routes - require specific permissions
router.post('/role',accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('role.create'), createRole);
router.get('/roles', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('role.read'), getAllRoles);
router.get('/role/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('role.read'), getRole);
router.delete('/role/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('role.delete'), deleteRole);

// Permission management routes
router.get('/permissions', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('role.read'), getAllPermissions);
router.patch('/role/:id/permissions', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('role.update'), updatePermissionBasedOnRole);

// Role assignment routes - require role assignment permission
router.post('/assign-role', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('role.assign'), assignRole);

export default router; 