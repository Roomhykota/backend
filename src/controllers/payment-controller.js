import { PictureCategory, Prisma } from '@prisma/client';
import { FileUpload } from '../middlewares/index.js';
import { createPicture } from './property-controller.js';
import { SuccessResponse } from '../utils/common/success-response.js';
import { ErrorResponse } from '../utils/common/error-response.js';
import { StatusCodes } from 'http-status-codes';
import prisma from '../utils/database/connect.js';
import PaymentService from '../services/payment-service.js';
import { sendPaymentNotifications } from '../services/payment-notification-service.js';

const multiUploader = FileUpload.upload.any();
const paymentService = new PaymentService();

export async function createPayment(req, res) {
  try {
    await new Promise((resolve, reject) => {
      multiUploader(req, res, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    const paymentData = JSON.parse(req.body.data);

    const isUserExist = await prisma.user.findFirst({
      where: {
        id: paymentData.userId || paymentData.tenantId,
      },
    });

    if (!isUserExist) {
      throw new Error('User not found');
    }

    const uniqueKey = `${isUserExist.firstName} ${isUserExist.lastName} ${isUserExist.phone}`;

    const filesGroupedByFieldname = req.files.reduce((acc, file) => {
      if (!acc[file.fieldname]) {
        acc[file.fieldname] = [];
      }
      acc[file.fieldname].push(file);
      return acc;
    }, {});

    if (filesGroupedByFieldname.paymentReceipt) {
      const [paymentReceipt] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.paymentReceipt, `users/${uniqueKey}/payment-receipts`);
      paymentData.paymentReceipt = await createPicture({
        assetId: paymentReceipt.asset_id,
        publicId: paymentReceipt.public_id,
        secureUrl: paymentReceipt.secure_url,
        format: paymentReceipt.format,
        width: paymentReceipt.width,
        height: paymentReceipt.height,
        resourceType: paymentReceipt.resource_type,
      });
    }

    const result = await paymentService.createPayment(paymentData);

    try {
      sendPaymentNotifications({
        paymentId: result.id,
        amount: result.amount,
        status: result.status,
        transactionId: result.transactionId,
        propertyId: result.propertyId,
        tenantId: result.userId,
        ownerId: paymentData.ownerId,
        paymentType: result.paymentType,
        rentMonth: result.rentMonth,
      });
    } catch (notifyErr) {
      console.error('Payment notification failed:', notifyErr);
    }

    SuccessResponse.data = result;
    SuccessResponse.message = 'Payment created successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    console.log(error);
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getAllPayments(req, res) {
  try {
    const filterQueries = {
      status: req.query.status,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      modeOfPayment: req.query.paymentMode,
    };

    const paginationQueries = {
      page: req.query.page,
      limit: req.query.limit,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    };

    const user = req.user;
    const role = await prisma.role.findFirst({
      where: {
        id: user.roleId,
      },
    });
    const roleName = role.name;

    const result = await paymentService.getAllPayments(filterQueries, paginationQueries, roleName, user.id);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Payments fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientValidationError) {
      ErrorResponse.success = false;
      delete ErrorResponse.data;
      ErrorResponse.message = 'Invalid filter or query parameters.';
      ErrorResponse.error = error.message
        .replace(/\n+/g, ' ') // Replace newlines with spaces
        .replace(/\s\s+/g, ' ') // Remove extra spaces
        .trim();
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    // Handle other types of errors
    ErrorResponse.success = false;
    ErrorResponse.message = 'Something went wrong while fetching properties.';
    delete ErrorResponse.data;
    ErrorResponse.error = error.message
      .replace(/\n+/g, ' ') // Replace newlines with spaces
      .replace(/\s\s+/g, ' ') // Remove extra spaces
      .trim();
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getPayment(req, res) {
  try {
    const id = req.params.id;
    const result = await paymentService.getPayment(id);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Payment Info fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function deletePayment(req, res) {
  try {
    const id = req.params.id;
    const payment = await paymentService.deletePayment(id);
    SuccessResponse.message = 'Payment deleted successfully';
    SuccessResponse.data = payment;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function updatePaymentStatus(req, res) {
  try {
    const id = req.params.id;
    const result = await paymentService.updatePaymentStatus(id, req.body.status.toUpperCase());
    SuccessResponse.data = result;
    SuccessResponse.message = 'Payment status updated successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
