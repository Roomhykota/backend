import { StatusCodes } from "http-status-codes";

/**
 * Validates profile update request data
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const validateProfileUpdate = (req, res, next) => {
  const { firstName, lastName, password, password_confirmation } = req.body;
  const errors = [];

  // Validate firstName if provided
  if (firstName !== undefined) {
    if (typeof firstName !== 'string' || firstName.trim().length === 0) {
      errors.push('firstName must be a non-empty string');
    } else if (firstName.trim().length > 50) {
      errors.push('firstName must be less than 50 characters');
    }
  }

  // Validate lastName if provided
  if (lastName !== undefined) {
    if (typeof lastName !== 'string' || lastName.trim().length === 0) {
      errors.push('lastName must be a non-empty string');
    } else if (lastName.trim().length > 50) {
      errors.push('lastName must be less than 50 characters');
    }
  }

  // Validate password if provided
  if (password !== undefined || password_confirmation !== undefined) {
    if (!password) {
      errors.push('password is required when password_confirmation is provided');
    } else if (!password_confirmation) {
      errors.push('password_confirmation is required when password is provided');
    } else if (password !== password_confirmation) {
      errors.push('password and password_confirmation must match');
    } else if (password.length < 6) {
      errors.push('password must be at least 6 characters long');
    } else if (password.length > 128) {
      errors.push('password must be less than 128 characters');
    }
  }

  // If there are validation errors, return them
  if (errors.length > 0) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      success: false,
      message: 'Validation failed',
      data: {},
      err: {
        validationErrors: errors
      }
    });
  }

  next();
}; 