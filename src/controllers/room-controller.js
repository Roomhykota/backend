import { SuccessResponse } from "../utils/common/success-response.js";
import { ErrorResponse } from "../utils/common/error-response.js";
import { StatusCodes } from "http-status-codes";
import RoomService from "../services/room-service.js";

const roomService = new RoomService();

export async function createRoom(req, res) {
  try {
    const data = {
      ...req.body,
      propertyId: req.params.propertyId,
    };
    const room = await roomService.createRoom(data);
    SuccessResponse.data = room;
    SuccessResponse.message = "Room created successfully";
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getRoom(req, res) {
  try {
    const room = await roomService.getRoom(req.params.id);
    SuccessResponse.data = room;
    SuccessResponse.message = "Room fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getRoomsByProperty(req, res) {
  try {
    const rooms = await roomService.getRoomsByProperty(req.params.propertyId, req.query);
    SuccessResponse.data = rooms;
    SuccessResponse.message = "Rooms fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getRoomWithHistory(req, res) {
  try {
    const room = await roomService.getRoomWithHistory(req.params.id);
    SuccessResponse.data = room;
    SuccessResponse.message = "Room history fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function updateRoom(req, res) {
  try {
    const room = await roomService.updateRoom(req.params.id, req.body);
    SuccessResponse.data = room;
    SuccessResponse.message = "Room updated successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function deleteRoom(req, res) {
  try {
    await roomService.deleteRoom(req.params.id);
    SuccessResponse.data = {};
    SuccessResponse.message = "Room deleted successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function updateRoomStatus(req, res) {
  try {
    const { status, maintenanceStatus } = req.body;
    const room = await roomService.updateRoomStatus(req.params.id, status, maintenanceStatus);
    SuccessResponse.data = room;
    SuccessResponse.message = "Room status updated successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function addTenant(req, res) {
  try {
    const { tenantId } = req.body;
    const room = await roomService.addTenant(req.params.id, tenantId);
    SuccessResponse.data = room;
    SuccessResponse.message = "Tenant added to room successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function removeTenant(req, res) {
  try {
    const { tenantId } = req.body;
    const room = await roomService.removeTenant(req.params.id, tenantId);
    SuccessResponse.data = room;
    SuccessResponse.message = "Tenant removed from room successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function assignTenant(req, res) {
  try {
    const { tenantId } = req.body;
    const room = await roomService.assignTenant(req.params.id, tenantId);
    SuccessResponse.data = room;
    SuccessResponse.message = "Tenant assigned to room successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function unassignTenant(req, res) {
  try {
    const room = await roomService.unassignTenant(req.params.id);
    SuccessResponse.data = room;
    SuccessResponse.message = "All tenants unassigned from room successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(error.statusCode || StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
