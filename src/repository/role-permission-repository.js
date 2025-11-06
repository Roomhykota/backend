import prisma from "../utils/database/connect.js";
import CrudRepository from "./crud-repository.js";
import { permissionsList } from "../prisma/seed/seed-role.js";

class RolePermissionRepository extends CrudRepository {
  constructor() {
    super(prisma.role);
  }

  // async create(data) {
  //   const { title, permissions } = data;
  //   const roleName = title.trim().toUpperCase().replace("/ /g", "_");

  //   try {
      

  //     const validPermissionIds = existingPermissions.map(
  //       (permission) => permission.id
  //     );
  //     // Check if any permissionsIds are invalid
  //     const invalidIds = permissionIds?.filter(
  //       (id) => !validPermissionIds.includes(id)
  //     );
  //     if (invalidIds?.length > 0) {
  //       throw new Error(`Invalid permission IDs: ${invalidIds.join(", ")}`);
  //     }

  //     const result = await prisma.role.create({
  //       data: {
  //         name: roleName,
  //         description: `Role for ${roleName.toLowerCase().replace(/_/g, " ")}`,
  //         permissions: ,
  //       },
  //       include: {
  //         permissions: true,
  //       },
  //     });
  //     return result;
  //   } catch (error) {
  //     throw error;
  //   }
  // }

  async assignRole(data) {
    const { userId, roleId } = data;
    try {
      const result = await prisma.user.update({
        where: { id: userId },
        data: {
          role: {
            connect: { id: roleId },
          },
        },
        include: {
          role: true,
        },
      });

      return result;
    } catch (error) {
      throw error;
    }
  }

  async updatePermission(id, permissions) {
    try {
      // Get the current role
      const currentRole = await prisma.role.findUnique({
        where: { id },
        select: {
          name: true,
          permissions: true,
        },
      });

      if (!currentRole) {
        throw new Error("Role not found");
      }

      if (currentRole.name === "SUPER_ADMIN") {
        throw new Error("Super admin role cannot be updated");
      }

      // Update the role with the new permissions array
      const result = await prisma.role.update({
        where: { id },
        data: {
          permissions: permissions,
        },
        select: {
          id: true,
          name: true,
          permissions: true,
          description: true,
        },
      });

      return result;
    } catch (error) {
      throw error;
    }
  }

  async deleteRole(id) {
    try {
      // await prisma.permission.deleteMany({ where: { roleId: id } });
      const result = await prisma.role.delete({ where: { id } });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllRoles(pagination, filters) {
    try {
      const result = await prisma.role.findMany({
        where: filters,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: {
          [pagination.sortBy]: pagination.sortOrder,
        },
        select: {
          id: true,
          name: true,
          description: true,
          permissions: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return {
        totalDocuments: result.length,
        currentPage: pagination.skip / pagination.limit + 1,
        totalPages: Math.ceil(result.length / pagination.limit),
        result,
      };
    } catch (error) {
      throw error;
    }
  }

  async getRole(id) {
    try {
      const result = await prisma.role.findFirst({
        where: { id },
        select: {
          id: true,
          name: true,
          description: true,
          permissions: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return result;
    } catch (error) {
      throw error;
    }
  }

  // get all permissions (now returns a static list since permissions are stored as strings)
  async getAllPermissions() {
    try {
      // Use the same permissions structure as defined in seed-role.js
      const allPermissions = Object.values(permissionsList).flat();
      
      return allPermissions.map(name => ({
        id: name, // Use name as ID since we don't have a separate permissions table
        name: name,
        description: `Permission to ${name.toLowerCase().replace(/\./g, ' ')}`,
      }));
    } catch (error) {
      throw error;
    }
  }
}

export default RolePermissionRepository;
