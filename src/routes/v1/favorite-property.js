import express from 'express';
import { toggleFavorite, getFavoriteProperties } from '../../controllers/favorite-property-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';

const router = express.Router();

/**
 * Favorite Property routes
 */
// Toggle favorite status (add if not favorite, remove if favorite)
router.patch('/favorites/:propertyId/toggle', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), toggleFavorite);

// Get all favorite properties for the authenticated tenant
router.get('/favorites', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), getFavoriteProperties);

export default router; 