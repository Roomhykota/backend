import { StatusCodes } from 'http-status-codes';
import { ErrorResponse } from '../utils/common/error-response.js';

export function validatePaymentInitiate(req, res, next) {
  const { amount, productInfo, firstName, email, phone, tenantId, ownerId, roomId, propertyId, quoteRequestId } = req.body;
  if (!amount) {
    ErrorResponse.message = 'Validation Error';
    ErrorResponse.error = {
      explanation: 'Amount is required',
    };
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }

  if (!productInfo) {
    ErrorResponse.message = 'Validation Error';
    ErrorResponse.error = {
      explanation: 'Product Info is required',
    };
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
  if (!firstName) {
    ErrorResponse.message = 'Validation Error';
    ErrorResponse.error = {
      explanation: 'First Name is required',
    };
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }

  if (!email) {
    ErrorResponse.message = 'Validation Error';
    ErrorResponse.error = {
      explanation: 'Email is required',
    };
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
  if (!phone) {
    ErrorResponse.message = 'Validation Error';
    ErrorResponse.error = {
      explanation: 'Phone is required',
    };
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
  if (!tenantId) {
    ErrorResponse.message = 'Validation Error';
    ErrorResponse.error = {
      explanation: 'Tenant ID is required',
    };
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
  if (!ownerId) {
    ErrorResponse.message = 'Validation Error';
    ErrorResponse.error = {
      explanation: 'Owner ID is required',
    };
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }

  if (!roomId && req.route.path === '/payment/initiate') {
    ErrorResponse.message = 'Validation Error';
    ErrorResponse.error = {
      explanation: 'Room ID is required',
    };
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
  if (!quoteRequestId && req.route.path === '/payment/initiate') {
    ErrorResponse.message = 'Validation Error';
    ErrorResponse.error = {
      explanation: 'Quote Request ID is required',
    };
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }

  if (!propertyId) {
    ErrorResponse.message = 'Validation Error';
    ErrorResponse.error = {
      explanation: 'Property ID is required',
    };
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
  next();
}
