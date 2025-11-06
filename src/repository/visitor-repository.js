import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';
import RolePermissionRepository from './role-permission-repository.js';
const rolePermissionService = new RolePermissionRepository();

class VisitorRepository extends CrudRepository {
  constructor() {
    super(prisma.visitor);
  }

  async findBy(data) {
    try {
      const response = await prisma.visitor.findUnique({
        where: data,
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async updateStatus(visitorId, status) {
    try {
      const result = await prisma.visitor.update({
        where: { id: visitorId },
        data: {
          status: status,
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllVisitors(searchFields = {}, sort = {}, skip = 1, limit = 10, userId, roleId) {
    try {
      const where = {};
      // for (const [key, value] of Object.entries(searchFields)) {
      //   if (value) {
      //     where[key] = { contains: value, mode: "insensitive" };
      //   }
      // }

      const role = await rolePermissionService.getRole(roleId);
      const roleName = role.name;

      if (roleName === 'PROPERTY_OWNER' && userId) {
        where.ownerId = userId;
      } else if (roleName === 'CITY_MANAGER' && userId) {
        const cityManager = await prisma.user.findUnique({
          where: { id: userId },
          include: {
            location: true,
          },
        });
        where.property = {
          cityId: cityManager.locationId,
        };
      } else if (roleName === 'AREA_MANAGER' && userId) {
        const areaManager = await prisma.user.findUnique({
          where: { id: userId },
          include: {
            location: true,
          },
        });
        where.property = {
          areaId: areaManager.locationId,
        };
      }

      const result = await prisma.visitor.findMany({
        where: where,
        include: {
          owner: true,
          tenant: true,
          property: true,
        },
        orderBy: sort,
        skip: skip,
        take: limit,
      });
      const total = await prisma.visitor.count({ where: where });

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

  async deleteVisitor(visitorId) {
    try {
      const result = await prisma.visitor.delete({
        where: { id: visitorId },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }
}

export { VisitorRepository };
