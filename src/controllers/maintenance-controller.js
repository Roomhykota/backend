import { SuccessResponse } from "../utils/common/success-response.js";
import { ErrorResponse } from "../utils/common/error-response.js";
import { StatusCodes } from "http-status-codes";
import { Prisma } from "@prisma/client";
import MaintenanceService from "../services/maintenance-service.js";

const maintenanceService = new MaintenanceService();

export async function createMaintenance(req, res) {
  try {
    const result = await maintenanceService.createMaintenance(req.body);
    SuccessResponse.data = result;
    SuccessResponse.message = "Maintenance request added successfully";
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getAllMaintenances(req, res) {
  try {
    const filterQueries = {
      searchText: req.query.searchText,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    };

    const paginationQueries = {
      page: req.query.page,
      limit: req.query.limit,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    };

    const result = await maintenanceService.getAllMaintenances(
      filterQueries,
      paginationQueries
    );
    SuccessResponse.data = result;
    SuccessResponse.message = "Maintenances requests fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientValidationError) {
      ErrorResponse.success = false;
      delete ErrorResponse.data;
      ErrorResponse.message = "Invalid filter or query parameters.";
      ErrorResponse.error = error.message
        .replace(/\n+/g, " ") // Replace newlines with spaces
        .replace(/\s\s+/g, " ") // Remove extra spaces
        .trim();
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    // Handle other types of errors
    ErrorResponse.success = false;
    ErrorResponse.message = "Something went wrong while fetching properties.";
    delete ErrorResponse.data;
    ErrorResponse.error = error.message
      .replace(/\n+/g, " ") // Replace newlines with spaces
      .replace(/\s\s+/g, " ") // Remove extra spaces
      .trim();
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getMaintenance(req, res) {
  try {
    const id = req.params.id;
    const result = await maintenanceService.getMaintenance(id);
    SuccessResponse.data = result;
    SuccessResponse.message = "Maintenance request fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function deleteMaintenance(req, res) {
  try {
    const id = req.params.id;
    const result = await maintenanceService.deleteMaintenance(id);
    SuccessResponse.message = "Maintenance request deleted successfully";
    SuccessResponse.data = result;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function updateMaintenanceStatus(req, res) {
  try {
    const id = req.params.id;
    const role = req.user.role;

    const result = await maintenanceService.updateMaintenanceStatus(
      id,
      role,
      req.body.status
    );
    SuccessResponse.data = result;
    SuccessResponse.message = "Maintenance request updated successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
