import express from 'express';
import {
  createReview,
  getPropertyReviews,
  getTenantReviews,
  getAllReviews,
  getReviewById,
  updateReview,
  deleteReview,
  getPropertyAverageRating,
  getReviewStats,
} from '../../controllers/review-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Review routes
 */
// Create a new review (only tenants can create reviews)
router.post('/reviews', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), createReview);

// Get all reviews for a specific property (public access)
router.get('/properties/:propertyId/reviews', getPropertyReviews);

// Get average rating for a property (public access)
router.get('/properties/:propertyId/rating', getPropertyAverageRating);

// Get all reviews by a specific tenant (authenticated access)
router.get('/tenants/:tenantId/reviews', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), getTenantReviews);

// Get all reviews with filtering (admin access)
router.get('/reviews', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('review.read'), getAllReviews);

// Get review statistics (admin access)
router.get('/reviews/stats', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('review.read'), getReviewStats);

// Get a specific review by ID (authenticated access)
router.get('/reviews/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('review.read'), getReviewById);

// Update a review (only the review owner can update)
router.patch('/reviews/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('review.update'), updateReview);

// Delete a review (only the review owner can delete)
router.delete('/reviews/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('review.delete'), deleteReview);

export default router;
