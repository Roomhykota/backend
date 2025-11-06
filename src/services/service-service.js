import { ServiceRepository } from "../repository/index.js";
// import { sendEmail } from "../utils/Email/email.js";

class ServiceService {
  constructor() {
    this.serviceRepository = new ServiceRepository();
  }

  async createService(data) {
    try {
      const service = await this.serviceRepository.create(data);
      return service;
    } catch (error) {
      throw error;
    }
  }

  async getServiceById(id) {
    try {
      const service = await this.serviceRepository.get(id);
      return service;
    } catch (error) {
      throw error;
    }
  }

  async getAllServices(data) {
    try {
      const searchFields = JSON.parse(data.searchFields || "{}");
      const sort = JSON.parse(data.sort || "{}");
      const page = parseInt(data.page) || 1;
      const limit = parseInt(data.limit) || 10;
      const skip = (page - 1) * limit;
      const services = await this.serviceRepository.getAllServices(searchFields, sort, skip, limit);
      return services;
    } catch (error) {
      throw error;
    }
  }

  async updateService(id, data) {
    try {
      const updatedService = await this.serviceRepository.update(id, data);
      return updatedService;
    } catch (error) {
      throw error;
    }
  }

  async deleteService(id) {
    try {
      await this.serviceRepository.delete(id);
    } catch (error) {
      throw error;
    }
  }

  // async sendServiceResponseEmail(serviceId, responseMessage) {
  //     try {
  //         const service = await this.getServiceById(serviceId);
  //         if (!service) {
  //             throw new Error("Service not found");
  //         }

  //         const emailContent = `<p>Hello ${service.name},</p><p>${responseMessage}</p>`;
  //         await sendEmail(service.email, "Service Response", emailContent);
  //     } catch (error) {
  //         throw error;
  //     }
  // }
}

export default ServiceService;
