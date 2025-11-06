import { DashboardService } from "../services/dashboard-service.js";
import { SuccessResponse } from "../utils/common/success-response.js";
import { ErrorResponse } from "../utils/common/error-response.js";
import { StatusCodes } from "http-status-codes";
import prisma from "../utils/database/connect.js";

const dashboardService = new DashboardService();

export async function getDashboardStats(req, res) {
  try {
    const stats = await dashboardService.getDashboardStats();
    SuccessResponse.data = stats;
    SuccessResponse.message = "Dashboard statistics retrieved successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getPropertyOwnerDashboard(req, res) {
  try {
    const ownerId = req.user.id;
    const dashboardData = await dashboardService.getPropertyOwnerDashboard(ownerId);
    SuccessResponse.data = dashboardData;
    SuccessResponse.message = "Property owner dashboard data retrieved successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

// Super Admin Dashboard
export async function getSuperAdminDashboard(req, res) {
  try {
    const dashboardData = await dashboardService.getSuperAdminDashboard();
    SuccessResponse.data = dashboardData;
    SuccessResponse.message = "Super admin dashboard data retrieved successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

// City Manager Dashboard
export async function getCityManagerDashboard(req, res) {
  try {
    const userId = req.user.id;
    
    // Get user with location to find their city
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        location: true,
      },
    });

    if (!user || !user.location) {
      ErrorResponse.error = "City manager location not found";
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    const cityId = user.location.id;
    const dashboardData = await dashboardService.getCityManagerDashboard(cityId);
    SuccessResponse.data = dashboardData;
    SuccessResponse.message = "City manager dashboard data retrieved successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

// Area Manager Dashboard
export async function getAreaManagerDashboard(req, res) {
  try {
    const userId = req.user.id;
    
    // Get user with location to find their area
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        location: true,
      },
    });

    if (!user || !user.location) {
      ErrorResponse.error = "Area manager location not found";
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    const areaId = user.location.id;
    const dashboardData = await dashboardService.getAreaManagerDashboard(areaId);
    SuccessResponse.data = dashboardData;
    SuccessResponse.message = "Area manager dashboard data retrieved successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
