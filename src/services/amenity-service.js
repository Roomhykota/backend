import { AmenityRepository } from "../repository/index.js";
// import { sendEmail } from "../utils/Email/email.js";

class AmenityService {
  constructor() {
    this.amenityRepository = new AmenityRepository();
  }

  async createAmenity(data) {
    try {
      const amenity = await this.amenityRepository.create(data);
      return amenity;
    } catch (error) {
      throw error;
    }
  }

  async getAmenityById(id) {
    try {
      const amenity = await this.amenityRepository.get(id);
      return amenity;
    } catch (error) {
      throw error;
    }
  }

  async getAllAmenities(data) {
    try {
      const searchFields = JSON.parse(data.searchFields || "{}");
      const sort = JSON.parse(data.sort || "{}");
      const page = parseInt(data.page) || 1;
      const limit = parseInt(data.limit) || 10;
      const skip = (page - 1) * limit;
      const amenities = await this.amenityRepository.getAllAmenities(
        searchFields,
        sort,
        skip,
        limit
      );
      return amenities;
    } catch (error) {
      throw error;
    }
  }

  async updateAmenity(id, data) {
    try {
      const updatedAmenity = await this.amenityRepository.update(id, data);
      return updatedAmenity;
    } catch (error) {
      throw error;
    }
  }

  async deleteAmenity(id) {
    try {
      await this.amenityRepository.delete(id);
    } catch (error) {
      throw error;
    }
  }

  // async sendAmenityResponseEmail(amenityId, responseMessage) {
  //     try {
  //         const amenity = await this.getAmenityById(amenityId);
  //         if (!amenity) {
  //             throw new Error("Amenity not found");
  //         }

  //         const emailContent = `<p>Hello ${amenity.name},</p><p>${responseMessage}</p>`;
  //         await sendEmail(amenity.email, "Amenity Response", emailContent);
  //     } catch (error) {
  //         throw error;
  //     }
  // }
}

export default AmenityService;
