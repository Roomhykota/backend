import express from 'express';
const router = express.Router();
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';
import { findOrCreateChatRoom, getChatRoom ,createQuoteRequestAndResponseandChat} from '../../controllers/chat-controller.js';

// All chat functionality is now handled via Socket.IO
// No REST routes needed - everything is real-time!

router.get('/rooms/:chatRoomId', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('chat.read'), getChatRoom);
router.post('/rooms/createChat', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('chat.read'),createQuoteRequestAndResponseandChat );


export default router; 