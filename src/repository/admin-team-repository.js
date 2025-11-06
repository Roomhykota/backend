/**
 * @description This is the repository for the admin team
 * @author @rahil-a
 * @version 1.0.0
 * @since 06-04-2025
 * TODO: This is no longer used, we are using user repository for admin team
 */

import { FileUpload } from "../middlewares/index.js";
import prisma from "../utils/database/connect.js";
import CrudRepository from "./crud-repository.js";

function removeNullValues(obj) {
  return Object.entries(obj).reduce((acc, [key, value]) => {
    if (value !== null && value !== undefined) {
      acc[key] = value;
    }
    return acc;
  }, {});
}

class AdminTeamRepository extends CrudRepository {
  constructor() {
    super(prisma.adminTeam);
  }

  async create(data) {
    const { adharCard, taxReceipt, utilityBill, ...userData } = data;
    const documents = [adharCard, taxReceipt, utilityBill];

    try {
      // using transaction for atomicity
      const result = await prisma.$transaction(async (tx) => {
        // create user
        const user = await tx.adminTeam.create({
          data: userData,
        });

        if (!user.id) throw new Error("User not created");

        for (const document of documents) {
          await tx.documents.create({
            data: {
              // User: {
              //   connect: {
              //     id: user.id,
              //   },
              // },
              // Document: {
              //   connect: {
              //     id: document.id,
              //   },
              // },
              documentId: document.id,
              adminTeamId: user.id,
              documentType:
                document === adharCard
                  ? "ADHAR_CARD"
                  : document === taxReceipt
                  ? "TAX_RECEIPT"
                  : "UTILITY_BILL",
            },
          });
        }

        return user;
      });

      const newUser = await this.getById(result.id);
      return newUser;
    } catch (error) {
      if (adharCard) {
        await FileUpload.deleteFileFromCloudinary(adharCard.publicId);
        await prisma.picture.delete({
          where: {
            id: adharCard.id,
          },
        });
      }
      if (taxReceipt) {
        await FileUpload.deleteFileFromCloudinary(taxReceipt.publicId);
        await prisma.picture.delete({
          where: {
            id: taxReceipt.id,
          },
        });
      }

      if (utilityBill) {
        await FileUpload.deleteFileFromCloudinary(utilityBill.publicId);
        await prisma.picture.delete({
          where: {
            id: utilityBill.id,
          },
        });
      }
      throw error;
    }
  }

  async getById(id) {
    try {
      const user = await prisma.adminTeam.findUnique({
        where: { id: id },
        include: {
          documents: true,
        },
      });

      user.documents = user.documents.map(removeNullValues);

      return user;
    } catch (error) {
      throw error;
    }
  }

  async getAll(filters, pagination) {
    try {
      const rolesTobeExcluded = ["TENANT", "SUPER_ADMIN"];
      const result = await prisma.adminTeam.findMany({
        where: filters,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: {
          [pagination.sortBy]: pagination.sortOrder,
        },
        include: {
          role: true,
        },
      });
      const total = await prisma.adminTeam.count({ where: filters });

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
      const result = await prisma.$transaction(async (tx) => {
        await tx.documents.deleteMany({
          where: { userId: id },
        });

        const user = await tx.user.delete({
          where: { id: id },
        });

        return user;
      });

      return result;
    } catch (error) {
      throw error;
    }
  }
}

export default AdminTeamRepository;
