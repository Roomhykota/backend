import prisma from "../utils/database/connect.js";
import CrudRepository from "./crud-repository.js";

class MaintenanceRepository extends CrudRepository {
  constructor() {
    super(prisma.maintenanceRequest);
  }

  async create(data) {
    try {
      const result = await prisma.maintenanceRequest.create({
        data,
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getById(id) {
    try {
      const user = await prisma.maintenanceRequest.findUnique({
        where: { id },
      });

      return user;
    } catch (error) {
      throw error;
    }
  }

  async getAll(filters, pagination) {
    try {
      const result = await prisma.maintenanceRequest.findMany({
        where: filters,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: {
          [pagination.sortBy]: pagination.sortOrder,
        },
        // include: {
        //   Property: true,
        // },
      });
      const total = await prisma.maintenanceRequest.count({ where: filters });

      return {
        totalDocuments: total,
        currentPage: pagination.skip / pagination.limit + 1,
        totalPages: Math.ceil(total / pagination.limit),
        result,
      };
    } catch (error) {
      
      throw error;
    }
  }

  async delete(id) {
    try {
      const result = await prisma.maintenanceRequest.delete({
        where: { id },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async updateStatus(id, role, status) {
    const dataToUpdate =
      role === "admin" || role === "super_admin"
        ? { acceptingStatus: status }
        : { requestStatus: status };

    try {
      const result = await prisma.maintenanceRequest.update({
        where: { id },
        data: dataToUpdate,
      });
      return result;
    } catch (error) {
      throw error;
    }
  }
}

export default MaintenanceRepository;
