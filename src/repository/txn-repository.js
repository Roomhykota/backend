import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';
import RolePermissionRepository from './role-permission-repository.js';
const rolePermissionService = new RolePermissionRepository();

class TxnRepository extends CrudRepository {
  constructor() {
    super(prisma.transaction);
  }

  async getAllTransactions(searchFields = {}, sort = {}, skip = 1, limit = 10, userId, roleId) {
    try {
      const where = {};

      const role = await rolePermissionService.getRole(roleId);
      const roleName = role.name;

      if (roleName === 'PROPERTY_OWNER' && userId) {
        where.ownerId = userId;
      } else if (roleName === 'CITY_MANAGER' || roleName === 'AREA_MANAGER') {
        throw new Error('City and Area managers cannot view transactions');
      }
      const result = await prisma.transaction.findMany({
        where: where,
        include: {
          owner: true,
          tenant: true,
        //   property: true,
        },
        orderBy: sort,
        skip: skip,
        take: limit,
      });
      const total = await prisma.transaction.count({ where: where });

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
}

export { TxnRepository };
