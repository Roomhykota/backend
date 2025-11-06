import { VisitorRepository } from "../repository/index.js";
// import { sendEmail } from "../utils/Email/email.js";

class VisitorService {
  constructor() {
    this.visitorRepository = new VisitorRepository();
  }

  async createVisitor(data) {
    try {
      const visitor = await this.visitorRepository.create(data);
      return visitor;
    } catch (error) {
      throw error;
    }
  }

  async getVisitorById(id) {
    try {
      const visitor = await this.visitorRepository.get(id);
      return visitor;
    } catch (error) {
      throw error;
    }
  }

  async getAllVisitors(data, userId, roleId) {
    try {
      const searchFields = JSON.parse(data.searchFields || "{}");
      const sort = JSON.parse(data.sort || "{}");
      const page = parseInt(data.page) || 1;
      const limit = parseInt(data.limit) || 10;
      const skip = (page - 1) * limit;
      const visitors = await this.visitorRepository.getAllVisitors(searchFields, sort, skip, limit, userId, roleId);
      return visitors;
    } catch (error) {
      throw error;
    }
  }

  async updateVisitor(id, data) {
    try {
      const updatedVisitor = await this.visitorRepository.update(id, data);
      return updatedVisitor;
    } catch (error) {
      throw error;
    }
  }

  async deleteVisitor(id) {
    try {
      await this.visitorRepository.delete(id);
    } catch (error) {
      throw error;
    }
  }

  // async sendEnquiryResponseEmail(enquiryId, responseMessage) {
  //     try {
  //         const enquiry = await this.getEnquiryById(enquiryId);
  //         if (!enquiry) {
  //             throw new Error("Enquiry not found");
  //         }

  //         const emailContent = `<p>Hello ${enquiry.name},</p><p>${responseMessage}</p>`;
  //         await sendEmail(enquiry.email, "Enquiry Response", emailContent);
  //     } catch (error) {
  //         throw error;
  //     }
  // }
}

export default VisitorService;
