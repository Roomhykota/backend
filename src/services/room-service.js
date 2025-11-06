import { RoomRepository } from "../repository/room-repository.js";
import { RoomTenantsRepository } from "../repository/room-tenants-repository.js";
import { StatusCodes } from "http-status-codes";
import AppError from "../utils/errors/app-error.js";

class RoomService {
  constructor() {
    this.roomRepository = new RoomRepository();
    this.roomTenantsRepository = new RoomTenantsRepository();
  }

  async createRoom(data) {
    try {
      const room = await this.roomRepository.create(data);
      return room;
    } catch (error) {
      console.log(error);
      throw new AppError("Error creating room", StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async getRoom(id) {
    try {
      const room = await this.roomRepository.findBy({ id });
      if (!room) {
        throw new AppError("Room not found", StatusCodes.NOT_FOUND, "Room with given id does not exist");
      }
      return room;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Error fetching room", StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async getRoomsByProperty(propertyId, filters = {}) {
    try {
      const rooms = await this.roomRepository.getRoomsByProperty(propertyId, filters);
      return rooms;
    } catch (error) {
      
      throw new AppError("Error fetching rooms", StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async getRoomWithHistory(roomId) {
    try {
      const room = await this.roomRepository.getRoomWithHistory(roomId);
      if (!room) {
        throw new AppError("Room not found", StatusCodes.NOT_FOUND, "Room with given id does not exist");
      }
      return room;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Error fetching room history", StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async updateRoom(id, data) {
    try {
      const room = await this.roomRepository.updateRoom(id, data);
      if (!room) {
        throw new AppError("Room not found", StatusCodes.NOT_FOUND, "Room with given id does not exist");
      }
      return room;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Error updating room", StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async deleteRoom(id) {
    try {
      const room = await this.roomRepository.deleteRoom(id);
      if (!room) {
        throw new AppError("Room not found", StatusCodes.NOT_FOUND, "Room with given id does not exist");
      }
      return room;
    } catch (error) {
      
      if (error instanceof AppError) throw error;
      throw new AppError("Error deleting room", StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async updateRoomStatus(roomId, status, maintenanceStatus = null) {
    try {
      const room = await this.roomRepository.updateRoomStatus(roomId, status, maintenanceStatus);
      if (!room) {
        throw new AppError("Room not found", StatusCodes.NOT_FOUND, "Room with given id does not exist");
      }
      return room;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Error updating room status", StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async assignTenant(roomId, tenantId) {
    try {
      const room = await this.roomRepository.findBy({ id: roomId });
      if (!room) {
        throw new AppError("Room not found", StatusCodes.NOT_FOUND, "Room with given id does not exist");
      }

      const tenantRoomData = {
        tenantId,
        roomId,
        propertyId: room.propertyId,
        startDate: new Date(),
        rentAmount: room.rent,
        depositAmount: room.rent,
      };

      try {
        const tenantRoom = await this.tenantRoomRepository.createTenantRoom(tenantRoomData);
        return {
          ...room,
          tenantRooms: [tenantRoom, ...(room.tenantRooms || [])],
        };
      } catch (error) {
        if (error.message === "Room is at full capacity") {
          throw new AppError("Room at capacity", StatusCodes.BAD_REQUEST, "Room is already at full capacity");
        }
        if (error.message === "Tenant is already assigned to this room") {
          throw new AppError("Tenant already assigned", StatusCodes.BAD_REQUEST, "Tenant is already assigned to this room");
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Error assigning tenant to room", StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async unassignTenant(roomId) {
    try {
      const room = await this.roomRepository.getRoomWithHistory(roomId);
      if (!room) {
        throw new AppError("Room not found", StatusCodes.NOT_FOUND, "Room with given id does not exist");
      }

      const activeTenantRooms = room.tenantRooms.filter((tr) => tr.status === "ACTIVE");

      if (activeTenantRooms.length === 0) {
        throw new AppError("No active tenants", StatusCodes.BAD_REQUEST, "Room has no active tenants to unassign");
      }

      for (const tenantRoom of activeTenantRooms) {
        await this.tenantRoomRepository.updateTenantRoomStatus(tenantRoom.id, "COMPLETED", "Tenant unassigned from room");
      }

      await this.roomRepository.updateRoomStatus(roomId, "VACANT");

      const updatedRoom = await this.roomRepository.update(roomId, {
        isAvailable: true,
      });

      return updatedRoom;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Error unassigning tenants from room", StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }

  async addTenant(roomId, tenantId) {
    return this.assignTenant(roomId, tenantId);
  }

  async removeTenant(roomId, tenantId) {
    try {
      const room = await this.roomRepository.findBy({ id: roomId });
      if (!room) {
        throw new AppError("Room not found", StatusCodes.NOT_FOUND, "Room with given id does not exist");
      }

      try {
        await this.tenantRoomRepository.removeTenantFromRoom(roomId, tenantId);

        await this.roomRepository.updateRoomAvailability(roomId);

        const updatedRoom = await this.roomRepository.findBy({ id: roomId });
        return updatedRoom;
      } catch (error) {
        if (error.message === "Tenant is not assigned to this room") {
          throw new AppError("Tenant not found", StatusCodes.BAD_REQUEST, "Tenant is not assigned to this room");
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Error removing tenant from room", StatusCodes.INTERNAL_SERVER_ERROR, error.message);
    }
  }
}

export default RoomService;
