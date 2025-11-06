import { StatusCodes } from 'http-status-codes';
import { ErrorResponse } from '../utils/common/index.js';
import AppError from '../utils/errors/app-error.js';
import prisma from '../utils/database/connect.js';

/**
 * Middleware to check if the authenticated user has a specific permission
 * @param {string} requiredPermission - The permission name to check for
 * @returns {Function} Express middleware function
 */
export const checkPermission = (requiredPermission) => {
  return async (req, res, next) => {
    try {
      // Check if user exists in request (should be set by auth middleware)
      if (!req.user) {
        throw new AppError('User not authenticated', StatusCodes.UNAUTHORIZED);
      }

      // Check if user has a role
      if (!req.user.roleId) {
        throw new AppError('User has no role assigned', StatusCodes.FORBIDDEN);
      }

      // Get user with role and permissions
      const userWithPermissions = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: {
          role: {
            select: {
              permissions: true,
            },
          },
        },
      });
      
      if (!userWithPermissions) {
        throw new AppError('User not found', StatusCodes.NOT_FOUND);
      }

      if (!userWithPermissions.role) {
        throw new AppError('User has no role assigned', StatusCodes.FORBIDDEN);
      }

      // Check if the role has the required permission
      const hasPermission = userWithPermissions.role.permissions.includes(requiredPermission);

      if (!hasPermission) {
        throw new AppError(
          `Access denied. Required permission: ${requiredPermission}`,
          StatusCodes.FORBIDDEN
        );
      }

      // Add user permissions to request for potential use in controllers
      req.userPermissions = userWithPermissions.role.permissions;
      
      next();
    } catch (error) {
      console.log('Permission check error:', error);
      ErrorResponse.error = error;
      ErrorResponse.message = error.message || 'Permission check failed';
      
      // Extract status code properly
      const statusCode = error.statusCode || StatusCodes.FORBIDDEN;
      return res.status(statusCode).json(ErrorResponse);
    }
  };
};

/**
 * Middleware to check if the authenticated user has any of the specified permissions
 * @param {string[]} requiredPermissions - Array of permission names to check for
 * @returns {Function} Express middleware function
 */
export const checkAnyPermission = (requiredPermissions) => {
  return async (req, res, next) => {
    try {
      // Check if user exists in request (should be set by auth middleware)
      if (!req.user) {
        throw new AppError('User not authenticated', StatusCodes.UNAUTHORIZED);
      }

      // Check if user has a role
      if (!req.user.roleId) {
        throw new AppError('User has no role assigned', StatusCodes.FORBIDDEN);
      }

      // Get user with role and permissions
      const userWithPermissions = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: {
          role: {
            select: {
              permissions: true,
            },
          },
        },
      });

      if (!userWithPermissions) {
        throw new AppError('User not found', StatusCodes.NOT_FOUND);
      }

      if (!userWithPermissions.role) {
        throw new AppError('User has no role assigned', StatusCodes.FORBIDDEN);
      }

      // Check if the role has any of the required permissions
      const userPermissionNames = userWithPermissions.role.permissions;
      const hasAnyPermission = requiredPermissions.some(permission => 
        userPermissionNames.includes(permission)
      );

      if (!hasAnyPermission) {
        throw new AppError(
          `Access denied. Required one of these permissions: ${requiredPermissions.join(', ')}`,
          StatusCodes.FORBIDDEN
        );
      }

      // Add user permissions to request for potential use in controllers
      req.userPermissions = userPermissionNames;
      
      next();
    } catch (error) {
      ErrorResponse.error = error;
      ErrorResponse.message = error.message || 'Permission check failed';
      const statusCode = error.statusCode || StatusCodes.FORBIDDEN;
      return res.status(statusCode).json(ErrorResponse);
    }
  };
};

/**
 * Middleware to check if the authenticated user has all of the specified permissions
 * @param {string[]} requiredPermissions - Array of permission names to check for
 * @returns {Function} Express middleware function
 */
export const checkAllPermissions = (requiredPermissions) => {
  return async (req, res, next) => {
    try {
      // Check if user exists in request (should be set by auth middleware)
      if (!req.user) {
        throw new AppError('User not authenticated', StatusCodes.UNAUTHORIZED);
      }

      // Check if user has a role
      if (!req.user.roleId) {
        throw new AppError('User has no role assigned', StatusCodes.FORBIDDEN);
      }

      // Get user with role and permissions
      const userWithPermissions = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: {
          role: {
            select: {
              permissions: true,
            },
          },
        },
      });

      if (!userWithPermissions) {
        throw new AppError('User not found', StatusCodes.NOT_FOUND);
      }

      if (!userWithPermissions.role) {
        throw new AppError('User has no role assigned', StatusCodes.FORBIDDEN);
      }

      // Check if the role has all of the required permissions
      const userPermissionNames = userWithPermissions.role.permissions;
      const hasAllPermissions = requiredPermissions.every(permission => 
        userPermissionNames.includes(permission)
      );

      if (!hasAllPermissions) {
        const missingPermissions = requiredPermissions.filter(
          permission => !userPermissionNames.includes(permission)
        );
        throw new AppError(
          `Access denied. Missing permissions: ${missingPermissions.join(', ')}`,
          StatusCodes.FORBIDDEN
        );
      }

      // Add user permissions to request for potential use in controllers
      req.userPermissions = userPermissionNames;
      
      next();
    } catch (error) {
      ErrorResponse.error = error;
      ErrorResponse.message = error.message || 'Permission check failed';
      const statusCode = error.statusCode || StatusCodes.FORBIDDEN;
      return res.status(statusCode).json(ErrorResponse);
    }
  };
};

/**
 * Middleware to check if the authenticated user has a specific role
 * @param {string} requiredRole - The role name to check for
 * @returns {Function} Express middleware function
 */
export const checkRole = (requiredRole) => {
  return async (req, res, next) => {
    try {
      // Check if user exists in request (should be set by auth middleware)
      if (!req.user) {
        throw new AppError('User not authenticated', StatusCodes.UNAUTHORIZED);
      }

      // Check if user has a role
      if (!req.user.roleId) {
        throw new AppError('User has no role assigned', StatusCodes.FORBIDDEN);
      }

      // Get user with role
      const userWithRole = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: {
          role: {
            select: {
              name: true,
              description: true,
            },
          },
        },
      });

      if (!userWithRole) {
        throw new AppError('User not found', StatusCodes.NOT_FOUND);
      }

      if (!userWithRole.role) {
        throw new AppError('User has no role assigned', StatusCodes.FORBIDDEN);
      }

      // Check if the user has the required role
      if (userWithRole.role.name !== requiredRole) {
        throw new AppError(
          `Access denied. Required role: ${requiredRole}`,
          StatusCodes.FORBIDDEN
        );
      }

      next();
    } catch (error) {
      ErrorResponse.error = error;
      ErrorResponse.message = error.message || 'Role check failed';
      const statusCode = error.statusCode || StatusCodes.FORBIDDEN;
      return res.status(statusCode).json(ErrorResponse);
    }
  };
}; 