import RolePermissionRepository from "../repository/role-permission-repository.js";

class RolePermissionService {
  constructor() {
    this.rolePermissionRepository = new RolePermissionRepository();
  }
  async createRole(data) {
    try {
      const roleData = {
        name: data.title.toUpperCase().replace(/\s+/g, '_'),
        description: "Role created by super admin",
        permissions: data.permissions,
        
      };
      const result = await this.rolePermissionRepository.create(roleData);
      return result;
    } catch (error) {
      throw error;
    }
  }
  async assignRole(data) {
    try {
      const result = await this.rolePermissionRepository.assignRole(data);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async updatePermission(id, data) {
    try {
      const result = await this.rolePermissionRepository.updatePermission(
        id,
        data
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllRoles(paginationQueries, filterRoles) {
    try {
      const paginationOptions = {};
      const filterConditions = [];

      if (filterRoles.length > 0) {
        filterConditions.push({
          name: {
            notIn: filterRoles,
          },
        });
      }

      const filterOptions =
        filterConditions.length > 0 ? { AND: filterConditions } : {};

      paginationOptions["sortBy"] = paginationQueries.sortBy || "createdAt";
      paginationOptions["sortOrder"] = paginationQueries.sortOrder || "asc";
      const page = parseInt(paginationQueries.page) || 1;
      paginationOptions["limit"] = parseInt(paginationQueries.limit) || 10;
      paginationOptions["skip"] = (page - 1) * paginationOptions["limit"];
      const result = await this.rolePermissionRepository.getAllRoles(
        paginationOptions,
        filterOptions
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getRole(id) {
    try {
      const result = await this.rolePermissionRepository.getRole(id);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async deleteRole(id) {
    try {
      const result = await this.rolePermissionRepository.deleteRole(id);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllPermissions() {
    try {
      const result = await this.rolePermissionRepository.getAllPermissions();
      return result;
    } catch (error) {
      throw error;
    }
  }
}

export default RolePermissionService;
