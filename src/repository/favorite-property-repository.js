import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';

class FavoritePropertyRepository extends CrudRepository {
  constructor() {
    super(prisma.favoriteProperty);
  }

  /**
   * Add a property to tenant's favorites
   * @param {string} tenantId - Tenant ID
   * @param {string} propertyId - Property ID
   * @returns {Promise<Object>} Created favorite property with property details
   */
  async addToFavorites(tenantId, propertyId) {
    try {
      const favoriteProperty = await prisma.favoriteProperty.create({
        data: {
          tenantId,
          propertyId,
        },
        include: {
          property: {
            include: {
              thumbnail: true,
              city: true,
              area: true,
              amenities: true,
              owners: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });
      return favoriteProperty;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Remove a property from tenant's favorites
   * @param {string} tenantId - Tenant ID
   * @param {string} propertyId - Property ID
   * @returns {Promise<Object>} Deleted favorite property
   */
  async removeFromFavorites(tenantId, propertyId) {
    try {
      const favoriteProperty = await prisma.favoriteProperty.delete({
        where: {
          tenantId_propertyId: {
            tenantId,
            propertyId,
          },
        },
        include: {
          property: {
            include: {
              thumbnail: true,
              city: true,
              area: true,
              amenities: true,
              owners: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });
      return favoriteProperty;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if a property is in tenant's favorites
   * @param {string} tenantId - Tenant ID
   * @param {string} propertyId - Property ID
   * @returns {Promise<Object|null>} Favorite property or null
   */
  async isFavorite(tenantId, propertyId) {
    try {
      const favoriteProperty = await prisma.favoriteProperty.findUnique({
        where: {
          tenantId_propertyId: {
            tenantId,
            propertyId,
          },
        },
      });
      return favoriteProperty;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all favorite properties for a tenant
   * @param {string} tenantId - Tenant ID
   * @param {Object} pagination - Pagination options { page, limit }
   * @returns {Promise<Object>} Favorite properties with pagination info
   */
  async getFavoriteProperties(tenantId, pagination = {}) {
    try {
      const { page = 1, limit = 10 } = pagination;
      const skip = (page - 1) * limit;

      const favoriteProperties = await prisma.favoriteProperty.findMany({
        where: { tenantId },
        include: {
          property: {
            include: {
              thumbnail: true,
              city: true,
              area: true,
              amenities: true,
              owners: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      });

      const total = await prisma.favoriteProperty.count({
        where: { tenantId },
      });

      return {
        data: favoriteProperties,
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
   * Toggle favorite status (add if not favorite, remove if favorite)
   * @param {string} tenantId - Tenant ID
   * @param {string} propertyId - Property ID
   * @returns {Promise<Object>} Result with action and data
   */
  async toggleFavorite(tenantId, propertyId) {
    try {
      const existingFavorite = await this.isFavorite(tenantId, propertyId);

      if (existingFavorite) {
        // Remove from favorites
        const removed = await this.removeFromFavorites(tenantId, propertyId);
        return {
          action: 'removed',
          data: removed,
        };
      } else {
        // Add to favorites
        const added = await this.addToFavorites(tenantId, propertyId);
        return {
          action: 'added',
          data: added,
        };
      }
    } catch (error) {
      throw error;
    }
  }
}

export default FavoritePropertyRepository; 