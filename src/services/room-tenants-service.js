import { RoomTenantsRepository } from '../repository/room-tenants-repository.js';
import { RoomRepository } from '../repository/room-repository.js';
import { StatusCodes } from 'http-status-codes';
import AppError from '../utils/errors/app-error.js';

class RoomTenantsService {
  constructor() {
    this.roomTenantsRepository = new RoomTenantsRepository();
    this.roomRepository = new RoomRepository();
  }

  async createRoomTenants(data) {
    try {
      // Check if room exists
      const room = await this.roomRepository.findBy({ id: data.roomId });

      if (!room) {
        throw new AppError('Room not found', StatusCodes.NOT_FOUND, 'Room with given id does not exist');
      }
      if (room.roomTenants.filter((r) => r.status === 'ACTIVE').length >= room.capacity) {
        throw new AppError('Room at capacity', StatusCodes.BAD_REQUEST, 'Room is already at full capacity');
      }
      const tenant = room.roomTenants.find((r) => r.tenantId === data.tenantId && r.status === 'ACTIVE');
      if (tenant) {
        console.log('tenant already assigned', data.tenantId, tenant);
        throw new AppError('Tenant already assigned', StatusCodes.BAD_REQUEST, 'Tenant is already assigned to this room');
      }

      const tenantRoom = await this.roomTenantsRepository.createRoomTenants(data, room);
      return tenantRoom;
    } catch (error) {
      // console.log(error);
      if (error instanceof AppError) throw error;
      throw new AppError('Error creating tenant room assignment', StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async getRoomTenantsByRoom(roomId) {
    try {
      const tenantRooms = await this.roomTenantsRepository.getRoomTenantsByRoom(roomId);
      return tenantRooms;
    } catch (error) {
      throw new AppError('Error fetching tenant room assignments', StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async getRoomTenantsByTenant(tenantId) {
    try {
      const tenantRooms = await this.roomTenantsRepository.getRoomTenantsByTenant(tenantId);
      return tenantRooms;
    } catch (error) {
      throw new AppError('Error fetching tenant room assignments', StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async updateRoomTenantsStatus(data) {
 
    try {
      try {
        const tenantRoom = await this.roomTenantsRepository.updateRoomTenantsStatus(data);
        return tenantRoom;
      } catch (error) {
        if (error.message === 'Tenant room assignment not found') {
          throw new AppError('Assignment not found', StatusCodes.NOT_FOUND, 'Tenant room assignment not found');
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error updating tenant room status', StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async getActiveRoomTenantsByRoom(roomId) {
    try {
      const tenantRooms = await this.roomTenantsRepository.getActiveRoomTenantsByRoom(roomId);
      return tenantRooms;
    } catch (error) {
      throw new AppError('Error fetching active tenant room assignments', StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async removeRoomTenantsFromRoom(roomId, tenantId) {
    try {
      try {
        const tenantRoom = await this.roomTenantsRepository.removeRoomTenantsFromRoom(roomId, tenantId);

        // Update room availability
        await this.roomRepository.updateRoomAvailability(roomId);

        return tenantRoom;
      } catch (error) {
        if (error.message === 'Tenant is not assigned to this room') {
          throw new AppError('Tenant not found', StatusCodes.BAD_REQUEST, 'Tenant is not assigned to this room');
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error removing tenant from room', StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async getRoomTenantsByProperty(propertyId) {
    try {
      const tenantRooms = await this.roomTenantsRepository.getRoomTenantsByProperty(propertyId);
      return tenantRooms;
    } catch (error) {
      // console.log(error);
      throw error;
    }
  }

  /**
   * Get all completed room tenant assignments for a specific tenant
   * @param {string} tenantId - The tenant ID
   * @param {Object} pagination - Pagination options { page, limit }
   * @returns {Promise<Object>} Object containing data and pagination info
   */
  async getCompletedRoomTenantsByTenant(tenantId, pagination = {}) {
    try {
      if (!tenantId) {
        throw new AppError('Tenant ID is required', StatusCodes.BAD_REQUEST, 'Tenant ID must be provided');
      }

      const result = await this.roomTenantsRepository.getCompletedRoomTenantsByTenant(tenantId, pagination);
      return result;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Error fetching completed room tenant assignments', StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }
}

export default RoomTenantsService;
