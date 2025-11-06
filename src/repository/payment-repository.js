import { FileUpload } from '../middlewares/index.js';
import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';

class PaymentRepository extends CrudRepository {
  constructor() {
    super(prisma.payment);
  }

  async create(data) {
    try {
      const result = await prisma.payment.create({
        data: {
          userId: data.userId || data.tenantId, // Support both for backward compatibility
          propertyId: data.propertyId,
          amount: data.amount,
          status: data?.status,
          paymentReceiptId: data?.paymentReceipt?.id,
          modeOfPayment: data?.modeOfPayment,
          transactionId: data?.transactionId,
          paymentType: data?.paymentType,
          rentMonth: data?.rentMonth ? data?.rentMonth : null,
        },
      });
      return result;
    } catch (error) {
      if (data.paymentReceipt) {
        await FileUpload.deleteFileFromCloudinary(data.paymentReceipt.publicId);
        await prisma.picture.delete({
          where: {
            id: data.paymentReceipt.id,
          },
        });
      }

      throw error;
    }
  }

  async getById(id) {
    try {
      const user = await prisma.payment.findUnique({
        where: { id },
      });

      return user;
    } catch (error) {
      throw error;
    }
  }

  async getAll(filters, pagination, roleName, userId) {
    try {
      const where = {};

      if (roleName === 'PROPERTY_OWNER' && userId) {
        where.property = {
          ownerId: userId,
        };
      } else if (roleName === 'CITY_MANAGER' || roleName === 'AREA_MANAGER') {
        throw new Error('City and Area managers cannot view payments');
      }

      const result = await prisma.payment.findMany({
        where: {
          ...filters,
          ...where,
        },
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: {
          [pagination.sortBy]: pagination.sortOrder,
        },
        include: {
          property: true,
          User: true,
          paymentRecipt: true,
        },
      });
      const total = await prisma.payment.count({
        where: {
          ...filters,
          ...where,
        },
      });

      return {
        totalDocuments: total,
        currentPage: pagination.skip / pagination.limit + 1,
        totalPages: Math.ceil(total / pagination.limit),
        result,
      };
    } catch (error) {
      throw error;
    }
  }

  async delete(id) {
    try {
      const result = await prisma.payment.delete({
        where: { id },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async updateStatus(id, status) {
    try {
      const result = await prisma.payment.update({
        where: { id },
        data: {
          status,
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }
}

export default PaymentRepository;
