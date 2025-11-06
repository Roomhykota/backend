import express from 'express';
import { createRoom, getRoom, getRoomsByProperty, getRoomWithHistory, updateRoom, deleteRoom, updateRoomStatus } from '../../controllers/room-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Room Routes
 */
// Add_Room
router.post('/property/:propertyId/room', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('room.create'), createRoom);    
// Update_Room
// router.put('/property/:propertyId/rooms/:roomId', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), updateRoom);

// View_Room
router.get('/property/:propertyId/rooms', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('room.read'), getRoomsByProperty);
// View_Room
router.get('/room/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('room.read'), getRoom);
// View_Room
router.get('/room/:id/history', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('room.read'), getRoomWithHistory);
// Edit_Room
router.patch('/room/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('room.update'), updateRoom);
// Delete_Room
router.delete('/room/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('room.delete'), deleteRoom);
// Edit_Room
router.patch('/room/:id/status', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('room.update'), updateRoomStatus);

export default router; 