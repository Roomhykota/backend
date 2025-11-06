import { SuccessResponse } from '../utils/common/success-response.js';
import { ErrorResponse } from '../utils/common/error-response.js';
import { StatusCodes } from 'http-status-codes';
import RoomTenantsService from '../services/room-tenants-service.js';

const roomTenantsService = new RoomTenantsService();

export async function assignRoomTenants(req, res) {
  try {
    const data = {
      ...req.body,
      roomId: req.body.roomId,
      propertyId: req.body.propertyId,
    };
  
    const tenantRoom = await roomTenantsService.createRoomTenants(data);
    SuccessResponse.data = tenantRoom;
    SuccessResponse.message = 'Tenant room assignment created successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    console.log(error);
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function unassignRoomTenants(req, res) {
  try {
    const data = {
      ...req.body,
      roomId: req.body.roomId,
      propertyId: req.body.propertyId,
    };
  
    const tenantRoom = await roomTenantsService.updateRoomTenantsStatus(data);
    SuccessResponse.data = tenantRoom;
    SuccessResponse.message = 'Tenant room assignment unassigned successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

  export async function getRoomTenantsByRoom(req, res) {
  try {
    const tenantRooms = await roomTenantsService.getRoomTenantsByRoom(req.params.roomId);
    SuccessResponse.data = tenantRooms;
    SuccessResponse.message = 'Tenant room assignments fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getRoomTenantsByTenant(req, res) {
  try {
    const tenantRooms = await roomTenantsService.getRoomTenantsByTenant(req.params.tenantId);
    SuccessResponse.data = tenantRooms;
    SuccessResponse.message = 'Tenant room assignments fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function updateRoomTenantsStatus(req, res) {
  try {
    const { status, checkOutNotes } = req.body;
    const tenantRoom = await roomTenantsService.updateRoomTenantsStatus(req.params.id, status, checkOutNotes);
    SuccessResponse.data = tenantRoom;
    SuccessResponse.message = 'Tenant room status updated successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getActiveRoomTenantsByRoom(req, res) {
  try {
    const tenantRooms = await roomTenantsService.getActiveRoomTenantsByRoom(req.params.roomId);
    SuccessResponse.data = tenantRooms;
    SuccessResponse.message = 'Active tenant room assignments fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getRoomTenantsByProperty(req, res) {
  try {
    const propertyId = req.params.propertyId;

    const tenantRooms = await roomTenantsService.getRoomTenantsByProperty(propertyId);

    SuccessResponse.data = tenantRooms;
    SuccessResponse.message = 'Tenant rooms fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Something went wrong while fetching tenant rooms';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get all completed room tenant assignments for a specific tenant
 * Supports pagination with query parameters: page, limit
 */
export async function getCompletedRoomTenantsByTenant(req, res) {
  try {
    const { tenantId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const pagination = {
      page: parseInt(page),
      limit: parseInt(limit),
    };

    const result = await roomTenantsService.getCompletedRoomTenantsByTenant(tenantId, pagination);

    SuccessResponse.data = result.data;
    SuccessResponse.message = 'Completed room tenant assignments fetched successfully';
    SuccessResponse.pagination = result.pagination;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Something went wrong while fetching completed room tenant assignments';
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
