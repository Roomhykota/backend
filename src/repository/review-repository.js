import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';

class ReviewRepository extends CrudRepository {
  constructor() {
    super(prisma.review);
  }

  /**
   * Create a new review
   * @param {Object} data - Review data
   * @returns {Promise<Object>} Created review with tenant and property details
   */
  async createReview(data) {
    try {
      const review = await prisma.review.create({
        data,
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          property: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
        },
      });
      return review;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all reviews for a specific property
   * @param {string} propertyId - Property ID
   * @param {Object} pagination - Pagination options { page, limit }
   * @returns {Promise<Object>} Reviews with pagination info
   */
  async getReviewsByProperty(propertyId, pagination = {}) {
    try {
      const { page = 1, limit = 10 } = pagination;
      const skip = (page - 1) * limit;

      const reviews = await prisma.review.findMany({
        where: { propertyId },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      });

      const total = await prisma.review.count({
        where: { propertyId },
      });

      return {
        data: reviews,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all reviews by a specific tenant
   * @param {string} tenantId - Tenant ID
   * @param {Object} pagination - Pagination options { page, limit }
   * @returns {Promise<Object>} Reviews with pagination info
   */
  async getReviewsByTenant(tenantId, pagination = {}) {
    try {
      const { page = 1, limit = 10 } = pagination;
      const skip = (page - 1) * limit;

      const reviews = await prisma.review.findMany({
        where: { tenantId },
        include: {
          property: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      });

      const total = await prisma.review.count({
        where: { tenantId },
      });

      return {
        data: reviews,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all reviews with comprehensive filtering and pagination
   * @param {Object} filters - Filter options
   * @param {Object} pagination - Pagination options { page, limit, sortBy, sortOrder }
   * @returns {Promise<Object>} Reviews with pagination info
   */
  async getAllReviews(filters = {}, pagination = {}, user) {
    try {
      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = pagination;
      const {
        propertyId,
        tenantId,
        rating,
        search,
        dateFrom,
        dateTo,
        ratings, // Array of ratings for multiple selection
      } = filters;
      const skip = (page - 1) * limit;

      const where = {};

      // Property filter
      if (propertyId && propertyId !== 'all') {
        where.propertyId = propertyId;
      }

      // Tenant filter
      if (tenantId) {
        where.tenantId = tenantId;
      }

      // Rating filter - support both single rating and multiple ratings
      if (rating) {
        where.rating = parseInt(rating);
      } else if (ratings && Array.isArray(ratings) && ratings.length > 0) {
        where.rating = {
          in: ratings.map((r) => parseInt(r)),
        };
      }

      // Date range filter
      if (dateFrom || dateTo) {
        where.createdAt = {};
        if (dateFrom) {
          where.createdAt.gte = new Date(dateFrom);
        }
        if (dateTo) {
          where.createdAt.lte = new Date(dateTo);
        }
      }

      // Global search across tenant name, property name, and review text
      if (search) {
        where.OR = [
          {
            tenant: {
              OR: [{ firstName: { contains: search, mode: 'insensitive' } }, { lastName: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }],
            },
          },
          {
            property: {
              OR: [{ name: { contains: search, mode: 'insensitive' } }, { address: { contains: search, mode: 'insensitive' } }],
            },
          },
          {
            review: { contains: search, mode: 'insensitive' },
          },
        ];
      }

      // Build orderBy clause
      let orderBy = {};
      switch (sortBy) {
        case 'rating':
          orderBy.rating = sortOrder;
          break;
        case 'tenant':
          orderBy.tenant = {
            firstName: sortOrder,
          };
          break;
        case 'property':
          orderBy.property = {
            name: sortOrder,
          };
          break;
        case 'dateCreated':
        case 'createdAt':
        default:
          orderBy.createdAt = sortOrder;
          break;
      }
      const role = await prisma.role.findUnique({
        where: {
          id: user.roleId,
        },
      });
      console.log('role', role);
      const roleName = role.name;
      const userId = user.id;
      let reviews = [];
      let total = 0;
      if (roleName === 'PROPERTY_OWNER' && userId) {
        const property = await prisma.property.findFirst({
          where: {
            ownerId: userId,
          },
          include: {
            reviews: {
              include: {
                tenant: true,
                property: true,
              },
            }
          },
          
        });
        total = await prisma.property.count({
          where: {
            ownerId: userId,
          },
          _count: {
            select: {
              reviews: true,
            },
          },
        });
        reviews = property.reviews;
      } else if (roleName === 'CITY_MANAGER' && userId) {
        const locationId = user.locationId;

        const property = await prisma.property.findMany({
          where: {
            cityId: locationId,
          },
          include: {
            reviews: {
              include: {
                tenant: true,
                property: true,
              },
            },
          },
          orderBy,
          skip,
          take: limit,
        });
        total = await prisma.property.count({
          where: {
            cityId: locationId,
          },
          _count: {
            select: {
              reviews: true,
            },
          },
        });
        reviews = property.flatMap((p) => p.reviews);
      } else if (roleName === 'AREA_MANAGER' && userId) {
        const locationId = user.locationId;

        const property = await prisma.property.findMany({
          where: {
            areaId: locationId,
          },
          include: {
            reviews: {
              include: {
                tenant: true,
                property: true,
              },
            },
          },
          orderBy,
          skip,
          take: limit,
        }); 
        total = await prisma.property.count({
          where: {
            areaId: locationId,
          },
          _count: {
            select: {
              reviews: true,
            },
          },
        });
        reviews = property.flatMap((p) => p.reviews);
      } else {
        reviews = await prisma.review.findMany({
          where,
          include: {
            tenant: true,
            property: true,
          },
        });
      }

      return {
        data: reviews,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get review by ID with tenant and property details
   * @param {string} id - Review ID
   * @returns {Promise<Object>} Review with details
   */
  async getReviewById(id) {
    try {
      const review = await prisma.review.findUnique({
        where: { id },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          property: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
        },
      });
      return review;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update a review
   * @param {string} id - Review ID
   * @param {Object} data - Update data
   * @returns {Promise<Object>} Updated review
   */
  async updateReview(id, data) {
    try {
      const review = await prisma.review.update({
        where: { id },
        data,
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          property: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
        },
      });
      return review;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if tenant has already reviewed a property
   * @param {string} tenantId - Tenant ID
   * @param {string} propertyId - Property ID
   * @returns {Promise<Object|null>} Existing review or null
   */
  async getReviewByTenantAndProperty(tenantId, propertyId) {
    try {
      const review = await prisma.review.findFirst({
        where: {
          tenantId,
          propertyId,
        },
      });
      return review;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get average rating for a property
   * @param {string} propertyId - Property ID
   * @returns {Promise<Object>} Average rating and count
   */
  async getPropertyAverageRating(propertyId) {
    try {
      const result = await prisma.review.aggregate({
        where: { propertyId },
        _avg: {
          rating: true,
        },
        _count: {
          rating: true,
        },
      });

      return {
        averageRating: result._avg.rating || 0,
        totalReviews: result._count.rating || 0,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete a review
   * @param {string} id - Review ID
   * @returns {Promise<Object>} Deleted review
   */
  async deleteReview(id) {
    try {
      const review = await prisma.review.delete({
        where: { id },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          property: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
        },
      });
      return review;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get review statistics (total reviews, average rating, rating distribution, recent reviews)
   * @param {Object} filters - Optional date range filters
   * @param {Object} user - User object with role and location information
   * @returns {Promise<Object>} Review statistics
   */
  async getReviewStats(filters = {}, user) {
    try {
      const { dateFrom, dateTo } = filters;
      
      // First, determine which properties the user can access based on their role
      let accessiblePropertyIds = null;
      
      if (user && user.roleId) {
        const role = await prisma.role.findUnique({
          where: { id: user.roleId }
        });
        
        if (role) {
          const roleName = role.name;
          
          if (roleName === 'PROPERTY_OWNER' && user.id) {
            // Property owners can only see stats from their own properties
            const ownedProperties = await prisma.property.findMany({
              where: { ownerId: user.id },
              select: { id: true }
            });
            accessiblePropertyIds = ownedProperties.map(p => p.id);
            
          } else if (roleName === 'CITY_MANAGER' && user.locationId) {
            // City managers can see stats from properties in their city
            const cityProperties = await prisma.property.findMany({
              where: { cityId: user.locationId },
              select: { id: true }
            });
            accessiblePropertyIds = cityProperties.map(p => p.id);
            
          } else if (roleName === 'AREA_MANAGER' && user.locationId) {
            // Area managers can see stats from properties in their area
            const areaProperties = await prisma.property.findMany({
              where: { areaId: user.locationId },
              select: { id: true }
            });
            accessiblePropertyIds = areaProperties.map(p => p.id);
          }
          // Super admin can see all properties (accessiblePropertyIds remains null)
        }
      }
      
      // Build where clause for date filtering and property access
      const where = {};
      
      // If user has restricted access, filter by accessible properties
      if (accessiblePropertyIds !== null) {
        if (accessiblePropertyIds.length === 0) {
          // User has no accessible properties, return empty stats
          return {
            totalReviews: 0,
            averageRating: 0,
            ratingDistribution: {},
            recentReviews: 0,
          };
        }
        where.propertyId = { in: accessiblePropertyIds };
      }
      
      if (dateFrom || dateTo) {
        where.createdAt = {};
        if (dateFrom) {
          where.createdAt.gte = new Date(dateFrom);
        }
        if (dateTo) {
          where.createdAt.lte = new Date(dateTo);
        }
      }

      // Get total reviews and average rating
      const aggregateResult = await prisma.review.aggregate({
        where,
        _count: {
          id: true,
        },
        _avg: {
          rating: true,
        },
      });

      // Get rating distribution (count of each rating 1-5)
      const ratingDistribution = await prisma.review.groupBy({
        by: ['rating'],
        where,
        _count: {
          rating: true,
        },
      });

      // Convert rating distribution to object format
      const ratingDistributionObj = {};
      ratingDistribution.forEach((item) => {
        ratingDistributionObj[item.rating] = item._count.rating;
      });

      // Get recent reviews (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const recentReviewsCount = await prisma.review.count({
        where: {
          ...where,
          createdAt: {
            gte: thirtyDaysAgo,
          },
        },
      });

      return {
        totalReviews: aggregateResult._count.id || 0,
        averageRating: aggregateResult._avg.rating || 0,
        ratingDistribution: ratingDistributionObj,
        recentReviews: recentReviewsCount,
      };
    } catch (error) {
      throw error;
    }
  }
}

export { ReviewRepository };
