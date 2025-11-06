import express from 'express';
import { createMaintenance, deleteMaintenance, getAllMaintenances, getMaintenance, updateMaintenanceStatus } from '../../controllers/maintenance-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Maintenance routes
 */
// Add_Maintenance_Request
router.post('/maintenance', createMaintenance);
// View_Maintenance_Request
router.get('/maintenances', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('maintenance.read'), getAllMaintenances);
// View_Maintenance_Request
router.get('/maintenance/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('maintenance.read'), getMaintenance);
// Delete_Maintenance_Request
router.delete('/maintenance/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('maintenance.delete'), deleteMaintenance);
// Edit_Maintenance_Request
router.patch('/maintenance/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('maintenance.update'), updateMaintenanceStatus);

export default router;  