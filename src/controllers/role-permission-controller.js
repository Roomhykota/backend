import { SuccessResponse } from '../utils/common/success-response.js';
import { ErrorResponse } from '../utils/common/error-response.js';
import { StatusCodes } from 'http-status-codes';
import RolePermissionService from '../services/role-permission-service.js';

const rolePermissionService = new RolePermissionService();

export async function createRole(req, res) {
  try {
    const result = await rolePermissionService.createRole(req.body);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Role created successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
export async function assignRole(req, res) {
  try {
    const result = await rolePermissionService.assignRole(req.body);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Role assigned successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
export async function updatePermissionBasedOnRole(req, res) {
  try {
    const roleId = req.params.id;
    const permissions = req.body?.permissions;

    const result = await rolePermissionService.updatePermission(roleId, permissions);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Role updated successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getAllRoles(req, res) {
  try {
    const paginationQueries = {
      page: req.query.page,
      limit: req.query.limit,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    };


    const filterRoles = req.query.filter ? ['TENANT', 'PROPERTY_OWNER', 'SUPER_ADMIN'] : [];

    const result = await rolePermissionService.getAllRoles(paginationQueries, filterRoles);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Roles fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

// get info of single role
export async function getRole(req, res) {
  try {
    const id = req.params.id;
    const result = await rolePermissionService.getRole(id);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Role fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function deleteRole(req, res) {
  try {
    const id = req.params.id;
    const result = await rolePermissionService.deleteRole(id);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Role deleted successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

// get all permissions
export async function getAllPermissions(req, res) {
  try {
    const result = await rolePermissionService.getAllPermissions();
    SuccessResponse.data = result;
    SuccessResponse.message = 'Permissions fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
