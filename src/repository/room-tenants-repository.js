import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';

class RoomTenantsRepository extends CrudRepository {
  constructor() {
    super(prisma.roomTenants);
  }

  getRoomCapacityByType(roomType) {
    switch (roomType) {
      case 'SINGLE':
        return 1;
      case 'DOUBLE':
        return 2;
      case 'TRIPLE':
        return 3;
      case 'QUADRUPLE':
        return 4;
      case 'SUITE':
        return 2; // Default suite capacity
      case 'OTHER':
        return 1; // Default capacity for other types
      default:
        return 1;
    }
  }

  async createRoomTenants(data, room) {
    try {
      // Create the tenant room assignment
      const tenantRoom = await prisma.roomTenants.create({
        data,
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
            },
          },
          room: true,
        },
      });

      // Update room status and availability
      await prisma.room.update({
        where: { id: data.roomId },
        data: {
          status: 'OCCUPIED',
          isAvailable: room.roomTenants.length + 1 < room.capacity,
        },
      });

      return tenantRoom;
    } catch (error) {
      throw error;
    }
  }

  async getRoomTenantsByRoom(roomId) {
    try {
      const roomTenants = await prisma.roomTenants.findMany({
        where: { roomId },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
      return roomTenants;
    } catch (error) {
      throw error;
    }
  }

  async getRoomTenantsByTenant(tenantId) {
    try {
      const roomTenants = await prisma.roomTenants.findMany({
        where: { tenantId },
        include: {
          room: {
            include: {
              property: {
                select: {
                  id: true,
                  name: true,
                  address: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
      return roomTenants;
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

      return tenantRecord;
    } catch (error) {
      throw error;
    }
  }

  async updateRoomTenantsStatus(data) {
    try {
     
      const roomTenant = await prisma.roomTenants.findUnique({
        where: { id: data.tenantRoomId },
      });

      if (!roomTenant) {
        throw new Error('Room tenant assignment not found');
      }

      const updatedRoomTenant = await prisma.roomTenants.update({
        where: { id: data.tenantRoomId },
        data: {
          status: data.status,
          ...(data.status === 'COMPLETED' && { endDate: new Date() }),
          ...(data.checkOutNotes && { checkOutNotes: data.checkOutNotes }),
        },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
            },
          },
          room: true,
        },
      });
      console.log('updatedRoomTenant', updatedRoomTenant);

      // If the status is changed to COMPLETED, update the room availability
      if (data.status === 'COMPLETED') {
        const room = await prisma.room.findUnique({
          where: { id: roomTenant.roomId },
          include: {
            roomTenants: {
              where: {
                status: 'ACTIVE',
                id: { not: data.tenantRoomId }, // Exclude the one we just updated
              },
            },
          },
        });

        await prisma.room.update({
          where: { id: roomTenant.roomId },
          data: {
            status: room.roomTenants.filter((r) => r.status === 'ACTIVE').length > 0 ? 'OCCUPIED' : 'VACANT',
            isAvailable: room.roomTenants.filter((r) => r.status === 'ACTIVE').length < room.capacity,
          },
        });
      }

      return updatedRoomTenant;
    } catch (error) {
      throw error;
    }
  }

  async getActiveRoomTenantsByRoom(roomId) {
    try {
      const roomTenants = await prisma.roomTenants.findMany({
        where: {
          roomId,
          status: 'ACTIVE',
        },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
            },
          },
        },
      });
      return roomTenants;
    } catch (error) {
      throw error;
    }
  }

  async removeRoomTenantsFromRoom(roomId, tenantId) {
    try {
      // Find the active tenant room assignment
      const tenantRoom = await prisma.roomTenants.findFirst({
        where: {
          roomId,
          tenantId,
          status: 'ACTIVE',
        },
      });

      if (!roomTenant) {
        throw new Error('Tenant is not assigned to this room');
      }

      // Update the tenant room status to COMPLETED
      const updatedRoomTenant = await this.updateRoomTenantsStatus(roomTenant.id, 'COMPLETED', 'Tenant removed from room');

      return updatedRoomTenant;
    } catch (error) {
      throw error;
    }
  }

  async getRoomTenantsByProperty(propertyId) {
    try {
      // First verify if the property belongs to the owner
      const property = await prisma.property.findFirst({
        where: {
          id: propertyId,
        },
      });

      if (!property) {
        throw new Error('Property not found or you do not have permission to access it');
      }

      const roomTenants = await prisma.roomTenants.findMany({
        where: {
          propertyId,
        },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
              gender: true,
              dateOfBirth: true,
              profession: true,
              emergencyContactName: true,
              emergencyContactPhone: true,
              emergencyContactRelationship: true,
            },
          },
          room: {
            select: {
              id: true,
              roomNumber: true,
              floor: true,
              type: true,
              status: true,
              capacity: true,
              area: true,
              rent: true,
              amenities: true,
              description: true,
            },
          },
          property: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return roomTenants;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all completed room tenant assignments for a specific tenant
   * @param {string} tenantId - The tenant ID
   * @param {Object} pagination - Pagination options { page, limit }
   * @returns {Promise<Array>} Array of completed room tenant assignments
   */
  async getCompletedRoomTenantsByTenant(tenantId, pagination = {}) {
    try {
      const { page = 1, limit = 10 } = pagination;
      const skip = (page - 1) * limit;

      const roomTenants = await prisma.roomTenants.findMany({
        where: {
          tenantId,
          status: 'COMPLETED',
        },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
              gender: true,
              dateOfBirth: true,
              profession: true,
              emergencyContactName: true,
              emergencyContactPhone: true,
              emergencyContactRelationship: true,
            },
          },
          room: {
            select: {
              id: true,
              roomNumber: true,
              floor: true,
              type: true,
              status: true,
              capacity: true,
              area: true,
              rent: true,
              amenities: true,
              description: true,
            },
          },
          property: {
            select: {
              id: true,
              name: true,
              address: true,
              city: {
                select: {
                  id: true,
                  name: true,
                },
              },
              area: {
                select: {
                  id: true,
                  name: true,
                },
              },
              thumbnail:true
            },
          },
        },
        orderBy: {
          endDate: 'desc', // Most recent completed stays first
        },
        skip,
        take: limit,
      });

      // Get total count for pagination
      const total = await prisma.roomTenants.count({
        where: {
          tenantId,
          status: 'COMPLETED',
        },
      });

      return {
        data: roomTenants,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      throw error;
    }
  }
}

export { RoomTenantsRepository };
