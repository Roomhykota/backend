import express from 'express';
import { createTeam, getTeams, updateUser } from '../../controllers/users-controller.js';
import { deleteUser, getUser } from '../../controllers/admin-team-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Team routes
 */
// Add_Team
router.post('/team', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('team.create'), createTeam);
// View_Team
router.get('/teams', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('team.read'), getTeams);

/**
 * User management routes
 */
// View_User
router.get('/team/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('team.read'), getUser);
// Edit_User
router.patch('/user/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('team.update'), updateUser);
// Delete_User
router.delete('/team/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('team.delete'), deleteUser);

export default router; 