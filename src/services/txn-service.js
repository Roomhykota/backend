import { TxnRepository } from '../repository/index.js';

class TxnService {
  constructor() {
    this.txnRepository = new TxnRepository();
  }

  async getAllTransactions(data, userId, roleId) {
    try {
      const searchFields = JSON.parse(data.searchFields || '{}');
      const sort = JSON.parse(data.sort || '{}');
      const page = parseInt(data.page) || 1;
      const limit = parseInt(data.limit) || 10;
      const skip = (page - 1) * limit;
      const transactions = await this.txnRepository.getAllTransactions(searchFields, sort, skip, limit, userId, roleId);
      return transactions;
    } catch (error) {
      throw error;
    }
  }
}

export default TxnService;
