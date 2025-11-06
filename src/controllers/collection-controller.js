import { CollectionStatus } from '@prisma/client';
import CollectionService from '../services/collection-service.js';
import { SuccessResponse, ErrorResponse } from '../utils/common/index.js';
import { StatusCodes } from 'http-status-codes';

const collectionService = new CollectionService();

/**
 * Create a new collection
 */
export async function createCollection(req, res) {
  try {
    const { title, subtitle, properties, propertyIds, showOnHome, status, order, category } = req.body;
    const creatorId = req.user.id;

    // Use propertyIds if provided, otherwise use properties
    const propertyArray = propertyIds || properties || [];

    const collectionData = {
      title,
      subtitle,
      properties: propertyArray,
      showOnHome,
      status,
      order,
      category,
    };

    const collection = await collectionService.createCollection(collectionData, creatorId);

    SuccessResponse.data = collection;
    SuccessResponse.message = 'Collection created successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get collection by ID
 */
export async function getCollectionById(req, res) {
  try {
    const { id } = req.params;

    const collection = await collectionService.getCollectionById(id);

    SuccessResponse.data = collection;
    SuccessResponse.message = 'Collection fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get all collections with filtering and pagination
 */
export async function getAllCollections(req, res) {
  try {
    const { page, limit, title, createdBy, sortBy, sortOrder, status, showOnHome, order, category } = req.query;

    const filters = {};
    if (title) filters.title = title;
    if (createdBy) filters.createdBy = createdBy;
    if (status) filters.status = status;
    if (showOnHome) filters.showOnHome = showOnHome === 'true';
    if (order) filters.order = parseInt(order);
    if (category) filters.category = category;

    const pagination = {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 10,
      sortBy: sortBy || 'createdAt',
      sortOrder: sortOrder || 'desc',
    };

    const result = await collectionService.getAllCollections(filters, pagination);

    SuccessResponse.data = result;
    SuccessResponse.message = 'Collections fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Update collection
 */
export async function updateCollection(req, res) {
  try {
    const { id } = req.params;
    const { title, subtitle, properties, propertyIds, showOnHome, status, order, category } = req.body;
    const creatorId = req.user.id;

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (subtitle !== undefined) updateData.subtitle = subtitle;
    if (showOnHome !== undefined) updateData.showOnHome = showOnHome;
    if (status !== undefined) updateData.status = status;
    if (order !== undefined) updateData.order = order;
    if (category !== undefined) updateData.category = category;
    // Use propertyIds if provided, otherwise use properties
    if (propertyIds !== undefined || properties !== undefined) {
      const propertyArray = propertyIds || properties || [];
      updateData.properties = propertyArray;
    }

    const collection = await collectionService.updateCollection(id, updateData, creatorId);

    SuccessResponse.data = collection;
    SuccessResponse.message = 'Collection updated successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Delete collection
 */
export async function deleteCollection(req, res) {
  try {
    const { id } = req.params;
    const creatorId = req.user.id;

    const collection = await collectionService.deleteCollection(id, creatorId);

    SuccessResponse.data = collection;
    SuccessResponse.message = 'Collection deleted successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get collections by creator
 */
export async function getCollectionsByCreator(req, res) {
  try {
    const { creatorId } = req.params;
    const { page, limit } = req.query;

    const pagination = {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 10,
    };

    const result = await collectionService.getCollectionsByCreator(creatorId, pagination);

    SuccessResponse.data = result.data;
    SuccessResponse.message = 'Collections fetched successfully';
    SuccessResponse.pagination = result.pagination;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Add properties to collection
 */
export async function addPropertiesToCollection(req, res) {
  try {
    const { id } = req.params;
    const { propertyIds, properties } = req.body;
    const creatorId = req.user.id;

    // Use propertyIds if provided, otherwise use properties
    const propertyArray = propertyIds || properties || [];

    const collection = await collectionService.addPropertiesToCollection(id, propertyArray, creatorId);

    SuccessResponse.data = collection;
    SuccessResponse.message = 'Properties added to collection successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Remove properties from collection
 */
export async function removePropertiesFromCollection(req, res) {
  try {
    const { id } = req.params;
    const { propertyIds, properties } = req.body;
    const creatorId = req.user.id;

    // Use propertyIds if provided, otherwise use properties
    const propertyArray = propertyIds || properties || [];

    const collection = await collectionService.removePropertiesFromCollection(id, propertyArray, creatorId);

    SuccessResponse.data = collection;
    SuccessResponse.message = 'Properties removed from collection successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get collection statistics
 */
export async function getCollectionStats(req, res) {
  try {
    const { dateFrom, dateTo, createdBy } = req.query;

    const filters = {};
    if (dateFrom) filters.dateFrom = dateFrom;
    if (dateTo) filters.dateTo = dateTo;
    if (createdBy) filters.createdBy = createdBy;

    const stats = await collectionService.getCollectionStats(filters);

    SuccessResponse.data = stats;
    SuccessResponse.message = 'Collection statistics fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
} 