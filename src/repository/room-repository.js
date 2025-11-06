import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';

class RoomRepository extends CrudRepository {
  constructor() {
    super(prisma.room);
  }

  async findBy(data) {
    try {
      const response = await prisma.room.findUnique({
        where: data,
        include: {
          roomTenants: {
            where: { status: 'ACTIVE' },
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
          },
        },
      });
      return response;
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async getRoomsByProperty(propertyId, filters = {}) {
    try {
      const where = {
        propertyId,
        ...(filters.status && { status: filters.status }),
        ...(filters.type && { type: filters.type }),
        ...(filters.floor && { floor: parseInt(filters.floor) }),
      };

      const rooms = await prisma.room.findMany({
        where,
        include: {
          roomTenants: {
            where: { status: 'ACTIVE' },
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
          },
        },
      });
      return rooms;
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async getRoomWithHistory(roomId) {
    try {
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          roomTenants: {
            orderBy: {
              createdAt: 'desc',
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
          },
        },
      });
      return room;
    } catch (error) {
      throw error;
    }
  }

  async updateRoomStatus(roomId, status, maintenanceStatus = null) {
    try {
      const room = await prisma.room.update({
        where: { id: roomId },
        data: {
          status,
          ...(maintenanceStatus && { maintenanceStatus }),
        },
      });
      return room;
    } catch (error) {
      throw error;
    }
  }

  async updateRoomAvailability(roomId) {
    try {
      // Get the room with active tenant assignments
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          roomTenants: {
            where: { status: 'ACTIVE' },
          },
        },
      });

      if (!room) {
        throw new Error('Room not found');
      }

      // Calculate new status and availability
      const activeTenantsCount = room.roomTenants.length;
      const newStatus = activeTenantsCount > 0 ? 'OCCUPIED' : 'VACANT';
      const isAvailable = activeTenantsCount < room.capacity;

      // Update the room
      const updatedRoom = await prisma.room.update({
        where: { id: roomId },
        data: {
          status: newStatus,
          isAvailable: isAvailable,
        },
      });

      return updatedRoom;
    } catch (error) {
      throw error;
    }
  }

  // Legacy methods for backward compatibility
  async assignTenant(roomId, tenantId) {
    throw new Error('This method is deprecated. Use TenantRoomRepository.createTenantRoom instead.');
  }

  async unassignTenant(roomId) {
    throw new Error('This method is deprecated. Use TenantRoomRepository.updateTenantRoomStatus instead.');
  }

  // Keep these methods for backward compatibility but implement using the new methods
  async deleteRoom(id) {
    try {
      const room = await prisma.room.delete({
        where: { id },
      });
      return room;
    } catch (error) {
      throw error;
    }
  }

  async updateRoom(id, data) {
    try {
      const room = await prisma.room.update({
        where: { id },
        data,
      });
      return room;
    } catch (error) {
      throw error;
    }
  }
}

export { RoomRepository };
