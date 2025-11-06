import prisma from "../utils/database/connect.js";
import CrudRepository from "./crud-repository.js";

class AmenityRepository extends CrudRepository {
  constructor() {
    super(prisma.amenity);
  }

  async findBy(data) {
    try {
      const response = await prisma.amenity.findUnique({
        where: data,
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async updateStatus(amenityId, status) {
    try {
      const result = await prisma.amenity.update({
        where: { id: amenityId },
        data: {
          status: status,
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllAmenities(searchFields = {}, sort = {}, skip = 1, limit = 10) {
    try {
      const where = {};
      // for (const [key, value] of Object.entries(searchFields)) {
      //   if (value) {
      //     where[key] = { contains: value, mode: "insensitive" };
      //   }
      // }

      const result = await prisma.amenity.findMany({
        where: where,
        orderBy: sort,
        skip: skip,
        take: limit,
      });
      const total = await prisma.amenity.count({ where: where });

      return {
        totalDocuments: total,
        currentPage: skip / limit + 1,
        totalPages: Math.ceil(total / limit),
        result,
      };
    } catch (error) {
      
      throw error;
    }
  }

  async deleteAmenity(amenityId) {
    try {
      const result = await prisma.amenity.delete({
        where: { id: amenityId },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }
}

export { AmenityRepository };
