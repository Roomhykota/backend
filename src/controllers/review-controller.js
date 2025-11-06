import ReviewService from '../services/review-service.js';
import { SuccessResponse, ErrorResponse } from '../utils/common/index.js';
import { StatusCodes } from 'http-status-codes';

const reviewService = new ReviewService();

/**
 * Create a new review for a property
 */
export async function createReview(req, res) {
  try {
    const { propertyId, rating, review } = req.body;
    const tenantId = req.user.id; // Get tenant ID from authenticated user

    const reviewData = {
      propertyId,
      rating: parseInt(rating),
      review,
    };

    const newReview = await reviewService.createReview(reviewData, tenantId);

    SuccessResponse.data = newReview;
    SuccessResponse.message = 'Review created successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get all reviews for a specific property
 */
export async function getPropertyReviews(req, res) {
  try {
    const { propertyId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const pagination = {
      page: parseInt(page),
      limit: parseInt(limit),
    };

    const result = await reviewService.getReviewsByProperty(propertyId, pagination);

    SuccessResponse.data = result.data;
    SuccessResponse.message = 'Property reviews fetched successfully';
    SuccessResponse.pagination = result.pagination;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get all reviews by a specific tenant
 */
export async function getTenantReviews(req, res) {
  try {
    const { tenantId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const pagination = {
      page: parseInt(page),
      limit: parseInt(limit),
    };

    const result = await reviewService.getReviewsByTenant(tenantId, pagination);

    SuccessResponse.data = result.data;
    SuccessResponse.message = 'Tenant reviews fetched successfully';
    SuccessResponse.pagination = result.pagination;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get all reviews with comprehensive filtering and pagination
 */
export async function getAllReviews(req, res) {
  try {
    const {
      page = 1,
      limit = 10,
      propertyId,
      tenantId,
      rating,
      ratings, // Array of ratings for multiple selection
      search, // Global search
      dateFrom, // Date range start
      dateTo, // Date range end
      sortBy = 'createdAt', // Sort field
      sortOrder = 'desc', // Sort order
    } = req.query;
    const user = req.user;
    // Build filters object
    const filters = {};

    // Property filter
    if (propertyId && propertyId !== 'all') {
      filters.propertyId = propertyId;
    }

    // Tenant filter
    if (tenantId) {
      filters.tenantId = tenantId;
    }

    // Rating filters - support both single rating and multiple ratings
    if (rating) {
      filters.rating = rating;
    } else if (ratings) {
      // Handle ratings as comma-separated string or array
      if (typeof ratings === 'string') {
        filters.ratings = ratings.split(',').map((r) => r.trim());
      } else if (Array.isArray(ratings)) {
        filters.ratings = ratings;
      }
    }

    // Search filter
    if (search && search.trim()) {
      filters.search = search.trim();
    }

    // Date range filters
    if (dateFrom) {
      filters.dateFrom = dateFrom;
    }
    if (dateTo) {
      filters.dateTo = dateTo;
    }

    // Build pagination object
    const pagination = {
      page: parseInt(page),
      limit: parseInt(limit),
      sortBy,
      sortOrder,
    };

    const result = await reviewService.getAllReviews(filters, pagination, user);

    SuccessResponse.data = result.data;
    SuccessResponse.message = 'Reviews fetched successfully';
    SuccessResponse.pagination = result.pagination;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get a specific review by ID
 */
export async function getReviewById(req, res) {
  try {
    const { id } = req.params;
    const review = await reviewService.getReviewById(id);

    SuccessResponse.data = review;
    SuccessResponse.message = 'Review fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Update a review
 */
export async function updateReview(req, res) {
  try {
    console.log('updateReview----', req.body);
    const { id } = req.params;
    const { rating, review } = req.body;
    const tenantId = req.user.id; // Get tenant ID from authenticated user

    const updateData = {};
    if (rating !== undefined) updateData.rating = parseInt(rating);
    if (review !== undefined) updateData.review = review;

    const updatedReview = await reviewService.updateReview(id, updateData, tenantId);

    SuccessResponse.data = updatedReview;
    SuccessResponse.message = 'Review updated successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.log('updateReview error----', error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Delete a review
 */
export async function deleteReview(req, res) {
  try {
    const { id } = req.params;
    const tenantId = req.user.id; // Get tenant ID from authenticated user

    const deletedReview = await reviewService.deleteReview(id, tenantId);

    SuccessResponse.data = deletedReview;
    SuccessResponse.message = 'Review deleted successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get average rating for a property
 */
export async function getPropertyAverageRating(req, res) {
  try {
    const { propertyId } = req.params;
    const result = await reviewService.getPropertyAverageRating(propertyId);

    SuccessResponse.data = result;
    SuccessResponse.message = 'Property average rating fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get review statistics (total reviews, average rating, rating distribution, recent reviews)
 */
export async function getReviewStats(req, res) {
  try {
    const { dateFrom, dateTo } = req.query;

    const filters = {};
    if (dateFrom) filters.dateFrom = dateFrom;
    if (dateTo) filters.dateTo = dateTo;

    const stats = await reviewService.getReviewStats(filters);

    SuccessResponse.data = stats;
    SuccessResponse.message = 'Review statistics fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
} 