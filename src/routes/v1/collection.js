import express from 'express';
import {
  createCollection,
  getCollectionById,
  getAllCollections,
  updateCollection,
  deleteCollection,
  getCollectionsByCreator,
  addPropertiesToCollection,
  removePropertiesFromCollection,
  getCollectionStats,
} from '../../controllers/collection-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Collection routes
 */
// Create a new collection
router.post('/collections', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('collection.create'), createCollection);

// Get all collections with filtering and pagination
router.get('/collections', getAllCollections);

// Get collection statistics
router.get('/collections/stats', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('collection.read'), getCollectionStats);

// Get collection by ID
router.get('/collections/:id', getCollectionById);

// Update collection
router.patch('/collections/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('collection.update'), updateCollection);

// Delete collection
router.delete('/collections/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('collection.delete'), deleteCollection);

// Get collections by creator
router.get('/users/:creatorId/collections', getCollectionsByCreator);

// Add properties to collection
router.post('/collections/:id/properties', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('collection.update'), addPropertiesToCollection);

// Remove properties from collection
router.delete('/collections/:id/properties', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('collection.update'), removePropertiesFromCollection);

export default router; 