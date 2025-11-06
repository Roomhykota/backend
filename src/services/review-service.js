import { ReviewRepository } from '../repository/review-repository.js';
import { StatusCodes } from 'http-status-codes';
import AppError from '../utils/errors/app-error.js';

class ReviewService {
  constructor() {
    this.reviewRepository = new ReviewRepository();
  }

  /**
   * Create a new review
   * @param {Object} data - Review data
   * @param {string} tenantId - Tenant ID (from authenticated user)
   * @returns {Promise<Object>} Created review
   */
  async createReview(data, tenantId) {
    try {
      // Validate rating
      if (data.rating < 1 || data.rating > 5) {
        throw new AppError('Rating must be between 1 and 5', StatusCodes.BAD_REQUEST);
      }

      // Check if tenant has already reviewed this property
      const existingReview = await this.reviewRepository.getReviewByTenantAndProperty(tenantId, data.propertyId);
      if (existingReview) {
        throw new AppError('You have already reviewed this property', StatusCodes.CONFLICT);
      }

      // Create review with tenant ID from authenticated user
      const reviewData = {
        ...data,
        tenantId,
      };

      const review = await this.reviewRepository.createReview(reviewData);
      return review;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error creating review', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Get all reviews for a specific property
   * @param {string} propertyId - Property ID
   * @param {Object} pagination - Pagination options
   * @returns {Promise<Object>} Reviews with pagination
   */
  async getReviewsByProperty(propertyId, pagination = {}) {
    try {
      if (!propertyId) {
        throw new AppError('Property ID is required', StatusCodes.BAD_REQUEST);
      }

      const result = await this.reviewRepository.getReviewsByProperty(propertyId, pagination);
      return result;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error fetching property reviews', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Get all reviews by a specific tenant
   * @param {string} tenantId - Tenant ID
   * @param {Object} pagination - Pagination options
   * @returns {Promise<Object>} Reviews with pagination
   */
  async getReviewsByTenant(tenantId, pagination = {}) {
    try {
      if (!tenantId) {
        throw new AppError('Tenant ID is required', StatusCodes.BAD_REQUEST);
      }

      const result = await this.reviewRepository.getReviewsByTenant(tenantId, pagination);
      return result;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error fetching tenant reviews', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Get all reviews with comprehensive filtering and pagination
   * @param {Object} filters - Filter options including search, date range, ratings
   * @param {Object} pagination - Pagination options including sortBy, sortOrder
   * @returns {Promise<Object>} Reviews with pagination
   */
  async getAllReviews(filters = {}, pagination = {}, user) {
    try {
      // Validate and process filters
      const processedFilters = {};
      
      // Property filter
      if (filters.propertyId) {
        processedFilters.propertyId = filters.propertyId;
      }
      
      // Tenant filter
      if (filters.tenantId) {
        processedFilters.tenantId = filters.tenantId;
      }
      
      // Rating filters - support both single and multiple ratings
      if (filters.rating) {
        processedFilters.rating = filters.rating;
      } else if (filters.ratings && Array.isArray(filters.ratings)) {
        processedFilters.ratings = filters.ratings;
      }
      
      // Search filter
      if (filters.search && filters.search.trim()) {
        processedFilters.search = filters.search.trim();
      }
      
      // Date range filters
      if (filters.dateFrom) {
        processedFilters.dateFrom = filters.dateFrom;
      }
      if (filters.dateTo) {
        processedFilters.dateTo = filters.dateTo;
      }
      
      // Process pagination
      const processedPagination = {
        page: parseInt(pagination.page) || 1,
        limit: parseInt(pagination.limit) || 10,
        sortBy: pagination.sortBy || 'createdAt',
        sortOrder: pagination.sortOrder || 'desc'
      };
      
      // Validate sortBy options
      const validSortBy = ['createdAt', 'dateCreated', 'rating', 'tenant', 'property'];
      if (!validSortBy.includes(processedPagination.sortBy)) {
        processedPagination.sortBy = 'createdAt';
      }
      
      // Validate sortOrder
      const validSortOrder = ['asc', 'desc'];
      if (!validSortOrder.includes(processedPagination.sortOrder)) {
        processedPagination.sortOrder = 'desc';
      }
      
      // Validate limit
      if (processedPagination.limit > 100) {
        processedPagination.limit = 100;
      }

      const result = await this.reviewRepository.getAllReviews(processedFilters, processedPagination, user);
      return result;
    } catch (error) {
      console.log(error);
      if (error instanceof AppError) throw error;
      throw new AppError('Error fetching reviews', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Get review by ID
   * @param {string} id - Review ID
   * @returns {Promise<Object>} Review details
   */
  async getReviewById(id) {
    try {
      if (!id) {
        throw new AppError('Review ID is required', StatusCodes.BAD_REQUEST);
      }

      const review = await this.reviewRepository.getReviewById(id);
      if (!review) {
        throw new AppError('Review not found', StatusCodes.NOT_FOUND);
      }

      return review;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error fetching review', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Update a review
   * @param {string} id - Review ID
   * @param {Object} data - Update data
   * @param {string} tenantId - Tenant ID (for authorization)
   * @returns {Promise<Object>} Updated review
   */
  async updateReview(id, data, tenantId) {
    try {
      if (!id) {
        throw new AppError('Review ID is required', StatusCodes.BAD_REQUEST);
      }

      // Get existing review
      const existingReview = await this.reviewRepository.getReviewById(id);
      if (!existingReview) {
        throw new AppError('Review not found', StatusCodes.NOT_FOUND);
      }

      // Check if user owns this review
      // if (existingReview.tenantId !== tenantId) {
      //   throw new AppError( 'You can only update your own reviews', StatusCodes.FORBIDDEN);
      // }

      // Validate rating if provided
      if (data.rating && (data.rating < 1 || data.rating > 5)) {
        throw new AppError('Rating must be between 1 and 5', StatusCodes.BAD_REQUEST);
      }

      const review = await this.reviewRepository.updateReview(id, data);
      return review;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error updating review', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Delete a review
   * @param {string} id - Review ID
   * @param {string} tenantId - Tenant ID (for authorization)
   * @returns {Promise<Object>} Deleted review
   */
  async deleteReview(id, tenantId) {
    try {
      if (!id) {
        throw new AppError('Review ID is required', StatusCodes.BAD_REQUEST);
      }

      // Get existing review
      const existingReview = await this.reviewRepository.getReviewById(id);
      if (!existingReview) {
        throw new AppError('Review not found', StatusCodes.NOT_FOUND);
      }

      // Check if user owns this review
      // if (existingReview.tenantId !== tenantId) {
      //   throw new AppError('Unauthorized', StatusCodes.FORBIDDEN, 'You can only delete your own reviews');
      // }

      const review = await this.reviewRepository.deleteReview(id);
      return review;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error deleting review', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Get average rating for a property
   * @param {string} propertyId - Property ID
   * @returns {Promise<Object>} Average rating and count
   */
  async getPropertyAverageRating(propertyId) {
    try {
      if (!propertyId) {
        throw new AppError('Property ID is required', StatusCodes.BAD_REQUEST);
      }

      const result = await this.reviewRepository.getPropertyAverageRating(propertyId);
      return result;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error fetching property rating', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Get review statistics (total reviews, average rating, rating distribution, recent reviews)
   * @param {Object} filters - Optional date range filters
   * @returns {Promise<Object>} Review statistics
   */
  async getReviewStats(filters = {}) {
    try {
      const stats = await this.reviewRepository.getReviewStats(filters);
      return stats;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error fetching review statistics', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }
}

export default ReviewService; 