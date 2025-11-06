import FavoritePropertyService from '../services/favorite-property-service.js';
import { SuccessResponse, ErrorResponse } from '../utils/common/index.js';
import { StatusCodes } from 'http-status-codes';

const favoritePropertyService = new FavoritePropertyService();

/**
 * Toggle favorite status (add if not favorite, remove if favorite)
 */
export async function toggleFavorite(req, res) {
  try {
    const { propertyId } = req.params;
    const tenantId = req.user.id;

    const result = await favoritePropertyService.toggleFavorite(tenantId, propertyId);

    SuccessResponse.data = result.data;
    SuccessResponse.message = `Property ${result.action} from favorites successfully`;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get all favorite properties for a tenant
 */
export async function getFavoriteProperties(req, res) {
  try {
    const tenantId = req.user.id;
    const { page = 1, limit = 10 } = req.query;

    const pagination = {
      page: parseInt(page),
      limit: parseInt(limit),
    };

    const result = await favoritePropertyService.getFavoriteProperties(tenantId, pagination);

    SuccessResponse.data = result.data;
    SuccessResponse.message = 'Favorite properties fetched successfully';
    SuccessResponse.pagination = result.pagination;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
} 