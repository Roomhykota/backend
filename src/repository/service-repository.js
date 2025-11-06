import prisma from "../utils/database/connect.js";
import CrudRepository from "./crud-repository.js";

class ServiceRepository extends CrudRepository {
  constructor() {
    super(prisma.service);
  }

  async findBy(data) {
    try {
      const response = await prisma.service.findUnique({
        where: data,
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async updateStatus(serviceId, status) {
    try {
      const result = await prisma.service.update({
        where: { id: serviceId },
        data: {
          status: status,
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllServices(searchFields = {}, sort = {}, skip = 1, limit = 10) {
    try {
      const where = {};
      // for (const [key, value] of Object.entries(searchFields)) {
      //   if (value) {
      //     where[key] = { contains: value, mode: "insensitive" };
      //   }
      // }

      const result = await prisma.service.findMany({
        where: where,
        orderBy: sort,
        skip: skip,
        take: limit,
      });
      const total = await prisma.service.count({ where: where });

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

  async deleteService(serviceId) {
    try {
      const result = await prisma.service.delete({
        where: { id: serviceId },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }
}

export { ServiceRepository };
