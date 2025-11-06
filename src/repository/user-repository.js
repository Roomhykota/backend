import { ServerConfig } from "../config/index.js";
import prisma from "../utils/database/connect.js";
import CrudRepository from "./crud-repository.js";
import bcrypt from "bcrypt";

export function hashPassword(password) {
  const salt = bcrypt.genSaltSync(+ServerConfig.SALT);
  const hashedPassword = bcrypt.hashSync(password, salt);
  return hashedPassword;
}

class UserRepository extends CrudRepository {
  constructor() {
    super(prisma.user);
  }

  async create(data, options = {}) {
    try {
      const result = await prisma.user.create({
        data: data,
        include: options.include,
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getTeams(filters, pagination) {
    try {
      // const rolesTobeExcluded = ["TENANT", "SUPER_ADMIN"];
      const result = await prisma.user.findMany({
        where: filters,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: {
          [pagination.sortBy]: pagination.sortOrder,
        },
        include: {
          role: true,
          location: true,
        },
      });
      const total = await prisma.user.count({ where: filters });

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

  async createTeam(data) {
    try {
      const { roleId, password, location, ...rest } = data;

      const hashedPassword = hashPassword(password);

      const user = await prisma.user.create({
        data: {
          ...rest,
          password: hashedPassword,
          role: {
            connect: {
              id: roleId,
            },

            
          },
          location: location ? {
            connect: {
              id: location,
            },
          } : undefined,
        },
      });
      return user;
    } catch (error) {
      throw error;
    }
  }

  async findBy(data) {
    try {
      const response = await prisma.user.findUnique({
        where: data,
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async getUserByEmail(email) {
    try {
      const response = await prisma.user.findUnique({
        where: { email },
        include: {
          role: {
            select: {
              name: true,
            },
          },
        },
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async updateBank(userId, bankId) {
    try {
      const result = await prisma.user.update({
        where: { id: userId },
        data: {
          bank_accounts: {
            connect: { id: bankId },
          },
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async deleteBank(userId, bankId) {
    try {
      const result = await prisma.user.update({
        where: { id: userId },
        data: {
          bank_accounts: {
            disconnect: { id: bankId },
          },
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getProfile(user) {
    try {
      const { id } = user;


      const userData = await prisma.user.findUnique({
        where: { id },
        include: {
          // documents: false,
          image: {
            select: {
              secureUrl: true,
            },
          },

          role: {
            select: {
              permissions: true,
            },
          },
        },
      });


      delete userData.password;
      return userData;
    } catch (error) {
      throw error;
    }
  }

  async getAll(
    filterConditions,
    sortConditions,
    pageNum,
    limitNum,
    rolesToBeExcluded
  ) {
    if (rolesToBeExcluded) {
      filterConditions = {
        ...filterConditions,
        role: {
          NOT: {
            name: {
              in: rolesToBeExcluded,
            },
          },
        },
      };
    }
    try {
      const result = await prisma.user.findMany({
        where: filterConditions,
        include: {
          role: true,
        },
      });
      const totalDocuments = await prisma.user.count({
        where: filterConditions,
      });
      return {
        totalDocuments,
        currentPage: pageNum,
        totalPages: Math.ceil(result.length / limitNum),
        result,
      };
    } catch (error) {
      throw error;
    }
  }
}

export { UserRepository };
