import prisma from "../utils/database/connect.js";
import CrudRepository from "./crud-repository.js";

class EnquiryRepository extends CrudRepository {
  constructor() {
    super(prisma.query);
  }

  async findBy(data) {
    try {
      const response = await prisma.query.findUnique({
        where: data,
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async updateStatus(enquiryId, status) {
    try {
      const result = await prisma.query.update({
        where: { id: enquiryId },
        data: {
          status: status,
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllEnquiries(searchFields = {}, sort = {}, skip = 1, limit = 10) {
    try {
      const where = {};
      // for (const [key, value] of Object.entries(searchFields)) {
      //   if (value) {
      //     where[key] = { contains: value, mode: "insensitive" };
      //   }
      // }

      const result = await prisma.query.findMany({
        where: where,
        orderBy: sort,
        skip: skip,
        take: limit,
      });
      const total = await prisma.query.count({ where: where });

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

  async deleteEnquiry(enquiryId) {
    try {
      const result = await prisma.query.delete({
        where: { id: enquiryId },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }
}

export { EnquiryRepository };
