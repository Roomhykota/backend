import FavoritePropertyRepository from '../repository/favorite-property-repository.js';
import { StatusCodes } from 'http-status-codes';
import AppError from '../utils/errors/app-error.js';
import prisma from '../utils/database/connect.js';

class FavoritePropertyService {
  constructor() {
    this.favoritePropertyRepository = new FavoritePropertyRepository();
  }

  /**
   * Toggle favorite status (add if not favorite, remove if favorite)
   * @param {string} tenantId - Tenant ID
   * @param {string} propertyId - Property ID
   * @returns {Promise<Object>} Result with action and data
   */
  async toggleFavorite(tenantId, propertyId) {
    try {
      // Validate tenant exists and is a tenant
      const tenant = await prisma.user.findUnique({
        where: { id: tenantId },
        include: { role: true },
      });

      if (!tenant) {
        throw new AppError('Tenant not found', StatusCodes.NOT_FOUND);
      }

      if (tenant.role.name !== 'TENANT') {
        throw new AppError('Only tenants can toggle favorite properties', StatusCodes.FORBIDDEN);
      }

      // Validate property exists
      const property = await prisma.property.findUnique({
        where: { id: propertyId },
      });

      if (!property) {
        throw new AppError('Property not found', StatusCodes.NOT_FOUND);
      }

      const result = await this.favoritePropertyRepository.toggleFavorite(tenantId, propertyId);
      return result;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error toggling favorite property', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Get all favorite properties for a tenant
   * @param {string} tenantId - Tenant ID
   * @param {Object} pagination - Pagination options { page, limit }
   * @returns {Promise<Object>} Favorite properties with pagination
   */
  async getFavoriteProperties(tenantId, pagination = {}) {
    try {
      // Validate tenant exists and is a tenant
      const tenant = await prisma.user.findUnique({
        where: { id: tenantId },
        include: { role: true },
      });

      if (!tenant) {
        throw new AppError('Tenant not found', StatusCodes.NOT_FOUND);
      }

      if (tenant.role.name !== 'TENANT') {
        throw new AppError('Only tenants can view favorite properties', StatusCodes.FORBIDDEN);
      }

      const result = await this.favoritePropertyRepository.getFavoriteProperties(tenantId, pagination);
      return result;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error fetching favorite properties', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }
}

export default FavoritePropertyService; 