import PaymentRepository from "../repository/payment-repository.js";

class PaymentService {
  constructor() {
    this.paymentRepository = new PaymentRepository();
  }
  async createPayment(data) {
    try {
      const result = await this.paymentRepository.create(data);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getPayment(id) {
    try {
      const result = await this.paymentRepository.getById(id);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllPayments(filterQueries, paginationQueries, roleName, userId) {
    try {
      const { startDate, endDate, ...filterData } = filterQueries;

      const filterConditions = [];

      if (Object.keys(filterData).length > 0) {
        filterConditions.push({
          AND: Object.keys(filterData).map((key) => {
            return {
              [key]: {
                equals: filterData[key],
              },
            };
          }),
        });
      }

      if (startDate && endDate) {
        filterConditions.push({
          createdAt: {
            gte: new Date(startDate),
            lte: new Date(endDate),
          },
        });
      }

      const filterOptions =
        filterConditions.length > 0 ? { AND: filterConditions } : {};

      const paginationOptions = {};

      paginationOptions["sortBy"] = paginationQueries.sortBy || "createdAt";
      paginationOptions["sortOrder"] = paginationQueries.sortOrder || "desc";
      const page = parseInt(paginationQueries.page) || 1;
      paginationOptions["limit"] = parseInt(paginationQueries.limit) || 10;
      paginationOptions["skip"] = (page - 1) * paginationOptions["limit"];

      const result = await this.paymentRepository.getAll(
        filterOptions,
        paginationOptions,
        roleName,
        userId
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async deletePayment(id) {
    try {
      const response = await this.paymentRepository.delete(id);
      return response;
    } catch (error) {
      throw error;
    }
  }

  async updatePaymentStatus(id, status) {
    try {
      const response = await this.paymentRepository.updateStatus(id, status);
      return response;
    } catch (error) {
      throw error;
    }
  }
}

export default PaymentService;
