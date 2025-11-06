import { EnquiryRepository } from "../repository/index.js";
// import { sendEmail } from "../utils/Email/email.js";

class EnquiryService {
  constructor() {
    this.enquiryRepository = new EnquiryRepository();
  }

  async createEnquiry(data) {
    try {
      const enquiry = await this.enquiryRepository.create(data);
      return enquiry;
    } catch (error) {
      throw error;
    }
  }

  async getEnquiryById(id) {
    try {
      const enquiry = await this.enquiryRepository.get(id);
      return enquiry;
    } catch (error) {
      throw error;
    }
  }

  async getAllEnquiries(data) {
    try {
      const searchFields = JSON.parse(data.searchFields || "{}");
      const sort = JSON.parse(data.sort || "{}");
      const page = parseInt(data.page) || 1;
      const limit = parseInt(data.limit) || 10;
      const skip = (page - 1) * limit;
      const enquiries = await this.enquiryRepository.getAllEnquiries(searchFields, sort, skip, limit);
      return enquiries;
    } catch (error) {
      throw error;
    }
  }psch

  async updateEnquiry(id, data) {
    try {
      const updatedEnquiry = await this.enquiryRepository.update(id, data);
      return updatedEnquiry;
    } catch (error) {
      throw error;
    }
  }

  async deleteEnquiry(id) {
    try {
      await this.enquiryRepository.delete(id);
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

export default EnquiryService;
