import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';
import RolePermissionService from '../services/role-permission-service.js';

const rolePermissionService = new RolePermissionService();

class TenantRepository extends CrudRepository {
  constructor() {
    super(prisma.tenant);
  }

  async create(data) {
    const role = await prisma.role.findFirst({
      where: {
        name: 'TENANT',
      },
    });

    if (!role) {
      throw new Error('Tenant Role not found');
    }

    data.roleId = role.id;

    try {
      const result = await prisma.user.create({
        data,
        include: {
          payments: true,
          image: true,
          rentedProperty: true,
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async updateTenant(id, data) {
    try {
      const result = await prisma.user.update({
        where: { id },
        data,
        include: {
          payments: true,
          image: true,
          rentedProperty: true,
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getById(id) {
    try {
      const user = await prisma.user.findUnique({
        where: { id },
        include: {
          rentedProperty: true,
          payments: true,
          image: true,
        },
      });

      return user;
    } catch (error) {
      throw error;
    }
  }

  async getAll(filters, pagination, roleId, userId) {
    try {
      const role = await rolePermissionService.getRole(roleId);
      const roleName = role.name;
      
      const tenantRole = await prisma.role.findFirst({
        where: {
          name: 'TENANT',
        },
      });
      
      if (!tenantRole) {
        throw new Error('Tenant Role not found');
      }

      let result = [];
      let total = 0;

      // Handle different role-based filtering for REGISTERED TENANTS only
      if (roleName === 'PROPERTY_OWNER' && userId) {
        // For property owners: show only potentialTenants (registered tenants)
        const potentialTenants = await this.getPotentialTenantsForPropertyOwner(userId, filters, pagination);
        result = potentialTenants.result;
        total = potentialTenants.totalDocuments;

      } else if (roleName === 'CITY_MANAGER' || roleName === 'AREA_MANAGER') {
        // City and Area managers are NOT ALLOWED to see registered tenants
        result = [];
        total = 0;

      } else {
        // For super admins: show all registered tenants
        const allTenants = await this.getAllTenants(filters, pagination);
        result = allTenants.result;
        total = allTenants.totalDocuments;
      }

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

  // New method for Tenant Records (RoomTenants)
  async getAllRecords(filters, pagination, roleId, userId) {
    try {
      const role = await rolePermissionService.getRole(roleId);
      const roleName = role.name;

      let result = [];
      let total = 0;

      // Handle different role-based filtering for TENANT RECORDS
      if (roleName === 'PROPERTY_OWNER' && userId) {
        // For property owners: show roomTenants from their properties
        const roomTenants = await this.getRoomTenantsForPropertyOwner(userId, filters, pagination);
        result = roomTenants.result;
        total = roomTenants.totalDocuments;

      } else if (roleName === 'CITY_MANAGER' && userId) {
        // For city managers: show roomTenants from their city
        const cityManager = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            locationId: true,
          },
        });

        if (!cityManager?.locationId) {
          throw new Error('City manager city not found');
        }

        result = await this.getRoomTenantsByLocation(
          'cityId', 
          cityManager.locationId,
          filters, 
          pagination
        );
        total = await this.getRoomTenantsCountByLocation('cityId', cityManager.cityId, filters);

      } else if (roleName === 'AREA_MANAGER' && userId) {
        // For area managers: show roomTenants from their area
        const areaManager = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            locationId: true,
          },
        });

        if (!areaManager?.locationId) {
          throw new Error('Area manager area not found');
        }

        result = await this.getRoomTenantsByLocation(
          'areaId', 
          areaManager.locationId,
          filters, 
          pagination
        );
        total = await this.getRoomTenantsCountByLocation('areaId', areaManager.areaId, filters);

      } else {
        // For super admins: show all tenant records
        const allRoomTenants = await this.getAllRoomTenants(filters, pagination);
        result = allRoomTenants.result;
        total = allRoomTenants.totalDocuments;
      }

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

  // Helper method to get potential tenants for property owner
  async getPotentialTenantsForPropertyOwner(propertyOwnerId, filters, pagination) {
    const tenantRoleId = await this.getTenantRoleId();
    
    // Build where clause for potential tenants
    const whereClause = {
      potentialTenantId: propertyOwnerId,
      roleId: tenantRoleId,
    };

    // Handle search filters
    if (filters.AND) {
      for (const condition of filters.AND) {
        if (condition.OR) {
          // Handle search conditions
          const searchConditions = condition.OR.filter(cond => 
            cond.firstName || cond.lastName || cond.email || cond.phone || cond.address
          );
          if (searchConditions.length > 0) {
            whereClause.OR = searchConditions;
          }
        } else {
          // Handle other filters
          Object.assign(whereClause, condition);
        }
      }
    }

    const potentialTenants = await prisma.user.findMany({
      where: whereClause,
      skip: pagination.skip,
      take: pagination.limit,
      orderBy: {
        [pagination.sortBy]: pagination.sortOrder,
      },
      include: {
        payments: true,
        image: true,
        rentedProperty: true,
        city: true,
        area: true,
      },
    });

    const total = await prisma.user.count({
      where: whereClause
    });

    return {
      result: potentialTenants,
      totalDocuments: total
    };
  }

  // Helper method to get room tenants for property owner
  async getRoomTenantsForPropertyOwner(propertyOwnerId, filters, pagination) {
    // First get all properties owned by this property owner
    const ownedProperties = await prisma.property.findMany({
      where: { ownerId: propertyOwnerId },
      select: { id: true }
    });

    const propertyIds = ownedProperties.map(property => property.id);

    if (propertyIds.length === 0) {
      return { result: [], totalDocuments: 0 };
    }

    // Build where clause for room tenants
    const whereClause = {
      propertyId: { in: propertyIds },
    };

    // Handle search filters for room tenants
    if (filters.AND) {
      for (const condition of filters.AND) {
        if (condition.OR) {
          // Handle search conditions for tenant fields
          const searchConditions = condition.OR.filter(cond => cond.tenant);
          if (searchConditions.length > 0) {
            whereClause.tenant = {
              OR: searchConditions[0].tenant.OR
            };
          }
        } else {
          // Handle other filters
          Object.assign(whereClause, condition);
        }
      }
    }

    const roomTenants = await prisma.roomTenants.findMany({
      where: whereClause,
      skip: pagination.skip,
      take: pagination.limit,
      orderBy: {
        [pagination.sortBy]: pagination.sortOrder,
      },
      include: {
        tenant: {
          include: {
            payments: true,
            image: true,
            rentedProperty: true,
            city: true,
            area: true,
          }
        },
        room: true,
        property: {
          include: {
            city: true,
            area: true,
          }
        }
      },
    });

    const total = await prisma.roomTenants.count({
      where: whereClause
    });

    return {
      result: roomTenants,
      totalDocuments: total
    };
  }

  // Helper method to get room tenants by location (city or area)
  async getRoomTenantsByLocation(locationField, locationId, filters, pagination) {
    // Build where clause for room tenants by location
    const whereClause = {
      property: {
        [locationField]: locationId
      },
      // Include all statuses for managers - they should see all tenants
      status: {
        in: ['ACTIVE', 'SCHEDULED', 'COMPLETED', 'CANCELLED']
      },
    };

    // Handle search filters for room tenants
    if (filters.AND) {
      for (const condition of filters.AND) {
        if (condition.OR) {
          // Handle search conditions for tenant fields
          const searchConditions = condition.OR.filter(cond => cond.tenant);
          if (searchConditions.length > 0) {
            whereClause.tenant = {
              OR: searchConditions[0].tenant.OR
            };
          }
        } else {
          // Handle other filters
          Object.assign(whereClause, condition);
        }
      }
    }

    const roomTenants = await prisma.roomTenants.findMany({
      where: whereClause,
      skip: pagination.skip,
      take: pagination.limit,
      orderBy: {
        [pagination.sortBy]: pagination.sortOrder,
      },
      include: {
        tenant: {
          include: {
            payments: true,
            image: true,
            rentedProperty: true,
            city: true,
            area: true,
          }
        },
        room: true,
        property: {
          include: {
            city: true,
            area: true,
          }
        }
      },
    });

    return roomTenants;
  }

  // Helper method to get room tenants count by location
  async getRoomTenantsCountByLocation(locationField, locationId, filters) {
    const whereClause = {
      property: {
        [locationField]: locationId
      },
      // Include all statuses for managers - they should see all tenants
      status: {
        in: ['ACTIVE', 'SCHEDULED', 'COMPLETED', 'CANCELLED']
      },
    };

    // Handle search filters for room tenants count
    if (filters.AND) {
      for (const condition of filters.AND) {
        if (condition.OR) {
          const searchConditions = condition.OR.filter(cond => cond.tenant);
          if (searchConditions.length > 0) {
            whereClause.tenant = {
              OR: searchConditions[0].tenant.OR
            };
          }
        } else {
          Object.assign(whereClause, condition);
        }
      }
    }

    return await prisma.roomTenants.count({
      where: whereClause
    });
  }

  // Helper method to get all tenants (for super admin)
  async getAllTenants(filters, pagination) {
    const tenantRoleId = await this.getTenantRoleId();
    
    // Build where clause for all tenants
    const whereClause = {
      roleId: tenantRoleId,
    };

    // Handle search filters
    if (filters.AND) {
      for (const condition of filters.AND) {
        if (condition.OR) {
          // Handle search conditions
          const searchConditions = condition.OR.filter(cond => 
            cond.firstName || cond.lastName || cond.email || cond.phone || cond.address
          );
          if (searchConditions.length > 0) {
            whereClause.OR = searchConditions;
          }
        } else {
          // Handle other filters
          Object.assign(whereClause, condition);
        }
      }
    }

    const tenants = await prisma.user.findMany({
      where: whereClause,
      skip: pagination.skip,
      take: pagination.limit,
      orderBy: {
        [pagination.sortBy]: pagination.sortOrder,
      },
      include: {
        payments: true,
        image: true,
        rentedProperty: true,
        city: true,
        area: true,
      },
    });

    const total = await prisma.user.count({
      where: whereClause
    });

    return {
      result: tenants,
      totalDocuments: total
    };
  }

  // Helper method to get all room tenants (for super admin)
  async getAllRoomTenants(filters, pagination) {
    // Build where clause for all room tenants
    const whereClause = {};

    // Handle search filters for room tenants
    if (filters.AND) {
      for (const condition of filters.AND) {
        if (condition.OR) {
          // Handle search conditions for tenant fields
          const searchConditions = condition.OR.filter(cond => cond.tenant);
          if (searchConditions.length > 0) {
            whereClause.tenant = {
              OR: searchConditions[0].tenant.OR
            };
          }
        } else {
          // Handle other filters
          Object.assign(whereClause, condition);
        }
      }
    }

    const roomTenants = await prisma.roomTenants.findMany({
      where: whereClause,
      skip: pagination.skip,
      take: pagination.limit,
      orderBy: {
        [pagination.sortBy]: pagination.sortOrder,
      },
      include: {
        tenant: {
          include: {
            payments: true,
            image: true,
            rentedProperty: true,
            city: true,
            area: true,
          }
        },
        room: true,
        property: {
          include: {
            city: true,
            area: true,
          }
        }
      },
    });

    const total = await prisma.roomTenants.count({ where: whereClause });

    return {
      result: roomTenants,
      totalDocuments: total
    };
  }

  // Helper method to get tenant role ID
  async getTenantRoleId() {
    const tenantRole = await prisma.role.findFirst({
      where: { name: 'TENANT' }
    });
    return tenantRole?.id;
  }

  async delete(id) {
    try {
      const result = await prisma.user.delete({
        where: { id },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get a single tenant record by ID with all related data
   * @param {string} id - The tenant record ID
   * @returns {Promise<Object>} Tenant record with all related data
   */
  async getTenantRecord(id) {
    try {
      const tenantRecord = await prisma.roomTenants.findUnique({
        where: { id },
        include: {
          tenant: {
            include: {
              image: true,
              panCard: true,
              adharCard: true,
              city: true,
              area: true,
              location: true,
            },
          },
          room: {
            include: {
              property: {
                include: {
                  city: true,
                  area: true,
                  owners: {
                    select: {
                      id: true,
                      firstName: true,
                      lastName: true,
                      email: true,
                      phone: true,
                    },
                  },
                },
              },
            },
          },
          property: {
            include: {
              city: true,
              area: true,
              owners: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
        },
      });

      if (!tenantRecord) {
        throw new Error('Tenant record not found');
      }

      // get all payments for the tenant
      const payments = await prisma.payment.findMany({
        where: {
          userId: tenantRecord.tenant.id,
          propertyId: tenantRecord.property.id,
        },
      });

      return { ...tenantRecord, payments }; // return tenant record with all related data
    } catch (error) {
      throw error;
    }
  }
}

export { TenantRepository };
