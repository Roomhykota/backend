import PaymentAmountService from '../services/payment-amount-service.js';
import { SuccessResponse } from '../utils/common/success-response.js';
import { ErrorResponse } from '../utils/common/error-response.js';
import { StatusCodes } from 'http-status-codes';
import { PaymentAmountType } from '@prisma/client';

const paymentAmountService = new PaymentAmountService();

/**
 * Create a new payment amount configuration
 * Only super admin can create payment amounts
 */
async function createPaymentAmount(req, res) {
  try {
    const { id: userId, roleId } = req.user;
    
    // Check if user is super admin
    if (roleId !== 'super_admin') {
      ErrorResponse.error = 'Unauthorized';
      ErrorResponse.message = 'Only super admin can create payment amounts';
      return res.status(StatusCodes.FORBIDDEN).json(ErrorResponse);
    }

    const paymentAmount = await paymentAmountService.createPaymentAmount(req.body, userId);
    
    SuccessResponse.data = paymentAmount;
    SuccessResponse.message = 'Payment amount created successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    console.error('Create payment amount error:', error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Failed to create payment amount';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get all payment amounts with pagination and filtering
 * Only super admin can view payment amounts
 */
async function getAllPaymentAmounts(req, res) {
  try {
    const { id: userId, roleId } = req.user;
    
    // Check if user is super admin
    if (roleId !== 'super_admin') {
      ErrorResponse.error = 'Unauthorized';
      ErrorResponse.message = 'Only super admin can view payment amounts';
      return res.status(StatusCodes.FORBIDDEN).json(ErrorResponse);
    }

    const paymentAmounts = await paymentAmountService.getAllPaymentAmounts(req.query);
    
    SuccessResponse.data = paymentAmounts;
    SuccessResponse.message = 'Payment amounts fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.error('Get payment amounts error:', error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Failed to fetch payment amounts';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get payment amount by ID
 * Only super admin can view payment amounts
 */
async function getPaymentAmountById(req, res) {
  try {
    const { id: userId, roleId } = req.user;
    const { id } = req.params;
    
    // Check if user is super admin
    if (roleId !== 'super_admin') {
      ErrorResponse.error = 'Unauthorized';
      ErrorResponse.message = 'Only super admin can view payment amounts';
      return res.status(StatusCodes.FORBIDDEN).json(ErrorResponse);
    }

    const paymentAmount = await paymentAmountService.getPaymentAmountById(id);
    
    SuccessResponse.data = paymentAmount;
    SuccessResponse.message = 'Payment amount fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.error('Get payment amount by ID error:', error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Failed to fetch payment amount';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Update payment amount
 * Only super admin can update payment amounts
 */
async function updatePaymentAmount(req, res) {
  try {
    const { id: userId,  } = req.user;
    const { id } = req.params;

    

    const paymentAmount = await paymentAmountService.updatePaymentAmount(id, req.body, userId);
    
    SuccessResponse.data = paymentAmount;
    SuccessResponse.message = 'Payment amount updated successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.error('Update payment amount error:', error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Failed to update payment amount';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Delete payment amount (soft delete)
 * Only super admin can delete payment amounts
 */
async function deletePaymentAmount(req, res) {
  try {
    const { id: userId, roleId } = req.user;
    const { id } = req.params;
    
    // Check if user is super admin
    if (roleId !== 'super_admin') {
      ErrorResponse.error = 'Unauthorized';
      ErrorResponse.message = 'Only super admin can delete payment amounts';
      return res.status(StatusCodes.FORBIDDEN).json(ErrorResponse);
    }

    const paymentAmount = await paymentAmountService.deletePaymentAmount(id, userId);
    
    SuccessResponse.data = paymentAmount;
    SuccessResponse.message = 'Payment amount deleted successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.error('Delete payment amount error:', error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Failed to delete payment amount';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get payment amount by type (public endpoint for getting amounts)
 * This endpoint can be used by the frontend to get payment amounts
 */
async function getPaymentAmountByType(req, res) {
  try {
    const { type } = req.params;
    
    // Validate payment amount type
    if (!Object.values(PaymentAmountType).includes(type)) {
      ErrorResponse.error = 'Invalid payment amount type';
      ErrorResponse.message = 'Invalid payment amount type provided';
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    const paymentAmount = await paymentAmountService.getActivePaymentAmountByType(type);
    
    SuccessResponse.data = paymentAmount;
    SuccessResponse.message = 'Payment amount fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.error('Get payment amount by type error:', error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Failed to fetch payment amount';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get all payment amount types (public endpoint)
 * This endpoint can be used by the frontend to get available payment amount types
 */
async function getPaymentAmountTypes(req, res) {
  try {
    const types = Object.values(PaymentAmountType);
    
    SuccessResponse.data = types;
    SuccessResponse.message = 'Payment amount types fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.error('Get payment amount types error:', error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Failed to fetch payment amount types';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export {
  createPaymentAmount,
  getAllPaymentAmounts,
  getPaymentAmountById,
  updatePaymentAmount,
  deletePaymentAmount,
  getPaymentAmountByType,
  getPaymentAmountTypes
};