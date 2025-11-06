import prisma from '../utils/database/connect.js';

class PaymentAmountService {
  /**
   * Create a new payment amount configuration
   * @param {Object} data - Payment amount data
   * @param {string} userId - ID of the user creating the record
   * @returns {Promise<Object>} Created payment amount
   */
  async createPaymentAmount(data, userId) {
    try {
      // Check if payment amount type already exists
      const existingPaymentAmount = await prisma.paymentAmount.findUnique({
        where: { type: data.type },
      });

      if (existingPaymentAmount) {
        throw new Error(`Payment amount for type ${data.type} already exists`);
      }

      const paymentAmount = await prisma.paymentAmount.create({
        data: {
          ...data,
        },
      });

      return paymentAmount;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all payment amounts with optional filtering
   * @param {Object} query - Query parameters
   * @returns {Promise<Object>} Paginated payment amounts
   */
  async getAllPaymentAmounts(query = {}) {
    try {
      const { page = 1, limit = 10, type, isActive, search } = query;

      const skip = (parseInt(page) - 1) * parseInt(limit);
      const take = parseInt(limit);

      // Build where clause
      const where = {};

      if (type) {
        where.type = type;
      }

      if (isActive !== undefined) {
        where.isActive = isActive === 'true';
      }

      // Get total count
      const total = await prisma.paymentAmount.count({ where });

      // Get payment amounts
      const paymentAmounts = await prisma.paymentAmount.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      });

      return {
        data: paymentAmounts,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get payment amount by ID
   * @param {string} id - Payment amount ID
   * @returns {Promise<Object>} Payment amount
   */
  async getPaymentAmountById(id) {
    try {
      const paymentAmount = await prisma.paymentAmount.findUnique({
        where: { id },
      });

      if (!paymentAmount) {
        throw new Error('Payment amount not found');
      }

      return paymentAmount;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get payment amount by type
   * @param {PaymentAmountType} type - Payment amount type
   * @returns {Promise<Object>} Payment amount
   */
  async getPaymentAmountByType(type) {
    try {
      const paymentAmount = await prisma.paymentAmount.findUnique({
        where: { type },
      });

      if (!paymentAmount) {
        throw new Error(`Payment amount for type ${type} not found`);
      }

      return paymentAmount;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update payment amount
   * @param {string} id - Payment amount ID
   * @param {Object} data - Update data
   * @param {string} userId - ID of the user updating the record
   * @returns {Promise<Object>} Updated payment amount
   */
  async updatePaymentAmount(id, data, userId) {
    try {
      // check if user is super admin
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
        },
      });

      if (user.role.name !== 'SUPER_ADMIN') {
        throw new Error('User is not super admin');
      }

      // Check if payment amount exists
      const existingPaymentAmount = await prisma.paymentAmount.findUnique({
        where: { id },
      });

      if (!existingPaymentAmount) {
        throw new Error('Payment amount not found');
      }

      const paymentAmount = await prisma.paymentAmount.update({
        where: { id },
        data: {
          ...data,
        },
      });

      if (!paymentAmount) {
        throw new Error('Payment amount not found');
      }

      return paymentAmount;
    } catch (error) { 
      throw error;
    }
  }

  /**
   * Delete payment amount (soft delete by setting isActive to false)
   * @param {string} id - Payment amount ID
   * @param {string} userId - ID of the user deleting the record
   * @returns {Promise<Object>} Deleted payment amount
   */
  async deletePaymentAmount(id, userId) {
    try {
      // Check if payment amount exists
      const existingPaymentAmount = await prisma.paymentAmount.findUnique({
        where: { id },
      });

      if (!existingPaymentAmount) {
        throw new Error('Payment amount not found');
      }

      const paymentAmount = await prisma.paymentAmount.update({
        where: { id },
        data: {
          isActive: false,
          updatedBy: userId,
        },
      });

      if (!paymentAmount) {
        throw new Error('Payment amount not found');
      }

      return paymentAmount;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get active payment amount by type
   * @param {PaymentAmountType} type - Payment amount type
   * @returns {Promise<Object>} Active payment amount
   */
  async getActivePaymentAmountByType(type) {
    try {
      const paymentAmount = await prisma.paymentAmount.findFirst({
        where: {
          type,
          isActive: true,
        },
      });

      if (!paymentAmount) {
        throw new Error(`Active payment amount for type ${type} not found`);
      }

      return paymentAmount;
    } catch (error) {
      throw error;
    }
  }
}

export default PaymentAmountService;
