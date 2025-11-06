import prisma from '../utils/database/connect.js';

class DashboardRepository {
  async getTotalRevenue() {
    try {
      // Sum all payments that have been successfully paid
      const result = await prisma.payment.aggregate({
        _sum: {
          amount: true,
        },
        where: {
          status: 'PAID',
        },
      });
      return result._sum.amount || 0;
    } catch (error) {
      throw error;
    }
  }

  async getTotalStaff() {
    try {
      // Get non-tenant users by looking at role relationships
      // Get all roles except the tenant role
      const tenantRole = await prisma.role.findFirst({
        where: {
          name: 'TENANT',
        },
      });

      if (!tenantRole) {
        return await prisma.user.count(); // If no tenant role exists, count all users
      }

      // Count users who don't have the tenant role
      const count = await prisma.user.count({
        where: {
          NOT: {
            roleId: tenantRole.id,
          },
        },
      });

      return count;
    } catch (error) {
      throw error;
    }
  }

  async getTotalProperties() {
    try {
      const count = await prisma.property.count();
      return count;
    } catch (error) {
      throw error;
    }
  }

  async getVacantProperties() {
    try {
      // According to the schema, a property can have one tenant (rentedPropertyId in User)
      // So properties without a tenant relationship are vacant
      const count = await prisma.property.count({
        where: {
          tenant: null,
        },
      });
      return count;
    } catch (error) {
      throw error;
    }
  }

  async getTotalRooms() {
    try {
      const count = await prisma.room.count();
      return count;
    } catch (error) {
      throw error;
    }
  }

  async getVacantRooms() {
    try {
      const count = await prisma.room.count({
        where: {
          status: 'VACANT',
        },
      });
      return count;
    } catch (error) {
      throw error;
    }
  }

  async getTotalTenants() {
    try {
      const tenantRole = await prisma.role.findFirst({
        where: {
          name: 'TENANT',
        },
      });

      if (!tenantRole) return 0;

      const count = await prisma.user.count({
        where: {
          roleId: tenantRole.id,
        },
      });

      return count;
    } catch (error) {
      throw error;
    }
  }

  // Property Owner Dashboard Methods
  async getPropertyOwnerStats(ownerId) {
    try {
      if (!ownerId) {
        throw new Error('Owner ID is required');
      }

      // Get total rooms for the property owner
      const totalRooms = await prisma.room.count({
        where: {
          property: {
            ownerId: ownerId,
          },
        },
      });

      // Get total active tenants for the property owner
      const totalTenants = await prisma.roomTenants.count({
        where: {
          status: 'ACTIVE',
          property: {
            ownerId: ownerId,
          },
        },
      });

      // Get current month earnings (from transactions)
      const currentDate = new Date();
      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59, 999);

      const thisMonthEarnings = await prisma.transaction.aggregate({
        _sum: {
          amount: true,
        },
        where: {
          ownerId: ownerId,
          status: 'success',
          createdAt: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
      });

      // Get vacant seats calculation
      const roomsWithCapacity = await prisma.room.findMany({
        where: {
          property: {
            ownerId: ownerId,
          },
        },
        select: {
          id: true,
          capacity: true,
          roomTenants: {
            where: {
              status: 'ACTIVE',
            },
            select: {
              id: true,
            },
          },
        },
      });

      let totalCapacity = 0;
      let occupiedSeats = 0;

      roomsWithCapacity.forEach((room) => {
        totalCapacity += room.capacity || 0;
        occupiedSeats += room.roomTenants.length;
      });

      const vacantSeats = totalCapacity - occupiedSeats;

      return {
        totalRooms,
        totalTenants,
        thisMonthEarnings: thisMonthEarnings._sum.amount || 0,
        vacantSeats: Math.max(0, vacantSeats),
        totalCapacity,
        occupiedSeats,
      };
    } catch (error) {
      throw error;
    }
  }

  async getPropertyOwnerRecentTransactions(ownerId, limit = 10) {
    try {
      // Get recent transactions for the property owner
      const transactions = await prisma.transaction.findMany({
        where: {
          ownerId: ownerId,
          status: 'success',
        },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: limit,
      });

      return transactions;
    } catch (error) {
      throw error;
    }
  }

  async getPropertyOwnerMonthlyRevenue(ownerId, months = 12) {
    try {
      const currentDate = new Date();
      const monthlyRevenue = [];

      for (let i = 0; i < months; i++) {
        const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
        const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - i + 1, 0, 23, 59, 59, 999);

        const monthRevenue = await prisma.transaction.aggregate({
          _sum: {
            amount: true,
          },
          where: {
            ownerId: ownerId,
            status: 'success',
            createdAt: {
              gte: startOfMonth,
              lte: endOfMonth,
            },
          },
        });

        const monthName = startOfMonth.toLocaleString('default', { month: 'short' });
        const year = startOfMonth.getFullYear();

        monthlyRevenue.unshift({
          month: `${monthName} ${year}`,
          revenue: monthRevenue._sum.amount || 0,
          monthNumber: startOfMonth.getMonth(),
          year: year,
        });
      }

      return monthlyRevenue;
    } catch (error) {
      throw error;
    }
  }

  // Super Admin Dashboard Methods
  async getSuperAdminStats() {
    try {
      // Get total properties
      const totalProperties = await prisma.property.count();

      // Get total active tenants (from RoomTenants with ACTIVE status)
      const totalTenants = await prisma.user.count({
        where: {
          role: {
            name: 'TENANT',
          },
        },
      });

      // Get current month earnings (from transactions)
      const currentDate = new Date();
      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59, 999);

      const thisMonthEarnings = await prisma.transaction.aggregate({
        _sum: {
          amount: true,
        },
        where: {
          status: 'success',
          createdAt: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
      });

      // Get vacant seats calculation
      const roomsWithCapacity = await prisma.room.findMany({
        select: {
          id: true,
          capacity: true,
          roomTenants: {
            where: {
              status: 'ACTIVE',
            },
            select: {
              id: true,
            },
          },
        },
      });

      let totalCapacity = 0;
      let occupiedSeats = 0;

      roomsWithCapacity.forEach((room) => {
        totalCapacity += room.capacity || 0;
        occupiedSeats += room.roomTenants.length;
      });

      const vacantSeats = totalCapacity - occupiedSeats;

      return {
        totalProperties,
        totalTenants,
        thisMonthEarnings: thisMonthEarnings._sum.amount || 0,
        vacantSeats: Math.max(0, vacantSeats),
        totalCapacity,
        occupiedSeats,
      };
    } catch (error) {
      throw error;
    }
  }

  async getSuperAdminRecentTransactions(limit = 10) {
    try {
      // Get recent transactions for all properties (no filtering needed for Super Admin)
      const transactions = await prisma.transaction.findMany({
        where: {
          status: 'success',
        },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              image: true,
            },
          },
          owner: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              ownedProperties: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: limit,
      });

      return transactions;
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async getSuperAdminMonthlyRevenue(months = 12) {
    try {
      const currentDate = new Date();
      const monthlyRevenue = [];

      for (let i = 0; i < months; i++) {
        const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
        const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - i + 1, 0, 23, 59, 59, 999);

        const monthRevenue = await prisma.transaction.aggregate({
          _sum: {
            amount: true,
          },
          where: {
            status: 'success',
            createdAt: {
              gte: startOfMonth,
              lte: endOfMonth,
            },
          },
        });

        const monthName = startOfMonth.toLocaleString('default', { month: 'short' });
        const year = startOfMonth.getFullYear();

        monthlyRevenue.unshift({
          month: `${monthName} ${year}`,
          revenue: monthRevenue._sum.amount || 0,
          monthNumber: startOfMonth.getMonth(),
          year: year,
        });
      }

      return monthlyRevenue;
    } catch (error) {
      throw error;
    }
  }

  // City Manager Dashboard Methods
  async getCityManagerStats(cityId) {
    try {
      if (!cityId) {
        throw new Error('City ID is required');
      }

      // Get total properties in the city
      const totalProperties = await prisma.property.count({
        where: {
          cityId: cityId,
        },
      });

      // Get total active tenants in the city
      const totalTenants = await prisma.roomTenants.count({
        where: {
          status: 'ACTIVE',
          property: {
            cityId: cityId,
          },
        },
      });

      // Get vacant seats calculation for the city
      const roomsWithCapacity = await prisma.room.findMany({
        where: {
          property: {
            cityId: cityId,
          },
        },
        select: {
          id: true,
          capacity: true,
          roomTenants: {
            where: {
              status: 'ACTIVE',
            },
            select: {
              id: true,
            },
          },
        },
      });

      let totalCapacity = 0;
      let occupiedSeats = 0;

      roomsWithCapacity.forEach((room) => {
        totalCapacity += room.capacity || 0;
        occupiedSeats += room.roomTenants.length;
      });

      const vacantSeats = totalCapacity - occupiedSeats;

      return {
        totalProperties,
        totalTenants,
        thisMonthEarnings: 0, // City managers don't see earnings
        vacantSeats: Math.max(0, vacantSeats),
        totalCapacity,
        occupiedSeats,
      };
    } catch (error) {
      throw error;
    }
  }

  async getCityManagerRecentTransactions(cityId, limit = 10) {
    try {
      // Get recent transactions for properties in the city through ChatRoom
      const transactions = await prisma.transaction.findMany({
        where: {
          status: 'success',
          room: {
            propertyId: {
              not: null,
            },
            property: {
              cityId: cityId,
            },
          },
        },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          owner: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: limit,
      });

      return transactions;
    } catch (error) {
      throw error;
    }
  }

  async getCityManagerMonthlyRevenue(cityId, months = 12) {
    try {
      const currentDate = new Date();
      const monthlyRevenue = [];

      for (let i = 0; i < months; i++) {
        const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
        const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - i + 1, 0, 23, 59, 59, 999);

        const monthRevenue = await prisma.transaction.aggregate({
          _sum: {
            amount: true,
          },
          where: {
            status: 'success',
            room: {
              propertyId: {
                not: null,
              },
              property: {
                cityId: cityId,
              },
            },
            createdAt: {
              gte: startOfMonth,
              lte: endOfMonth,
            },
          },
        });

        const monthName = startOfMonth.toLocaleString('default', { month: 'short' });
        const year = startOfMonth.getFullYear();

        monthlyRevenue.unshift({
          month: `${monthName} ${year}`,
          revenue: monthRevenue._sum.amount || 0,
          monthNumber: startOfMonth.getMonth(),
          year: year,
        });
      }

      return monthlyRevenue;
    } catch (error) {
      throw error;
    }
  }

  // Area Manager Dashboard Methods
  async getAreaManagerStats(areaId) {
    try {
      if (!areaId) {
        throw new Error('Area ID is required');
      }

      // Get total properties in the area
      const totalProperties = await prisma.property.count({
        where: {
          areaId: areaId,
        },
      });

      // Get total active tenants in the area
      const totalTenants = await prisma.roomTenants.count({
        where: {
          status: 'ACTIVE',
          property: {
            areaId: areaId,
          },
        },
      });

      // Get vacant seats calculation for the area
      const roomsWithCapacity = await prisma.room.findMany({
        where: {
          property: {
            areaId: areaId,
          },
        },
        select: {
          id: true,
          capacity: true,
          roomTenants: {
            where: {
              status: 'ACTIVE',
            },
            select: {
              id: true,
            },
          },
        },
      });

      let totalCapacity = 0;
      let occupiedSeats = 0;

      roomsWithCapacity.forEach((room) => {
        totalCapacity += room.capacity || 0;
        occupiedSeats += room.roomTenants.length;
      });

      const vacantSeats = totalCapacity - occupiedSeats;

      return {
        totalProperties,
        totalTenants,
        thisMonthEarnings: 0, // Area managers don't see earnings
        vacantSeats: Math.max(0, vacantSeats),
        totalCapacity,
        occupiedSeats,
      };
    } catch (error) {
      throw error;
    }
  }

  async getAreaManagerRecentTransactions(areaId, limit = 10) {
    try {
      // Get recent transactions for properties in the area through ChatRoom
      const transactions = await prisma.transaction.findMany({
        where: {
          status: 'success',
          room: {
            propertyId: {
              not: null,
            },
            property: {
              areaId: areaId,
            },
          },
        },
        include: {
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          owner: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: limit,
      });

      return transactions;
    } catch (error) {
      throw error;
    }
  }

  async getAreaManagerMonthlyRevenue(areaId, months = 12) {
    try {
      const currentDate = new Date();
      const monthlyRevenue = [];

      for (let i = 0; i < months; i++) {
        const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
        const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - i + 1, 0, 23, 59, 59, 999);

        const monthRevenue = await prisma.transaction.aggregate({
          _sum: {
            amount: true,
          },
          where: {
            status: 'success',
            room: {
              propertyId: {
                not: null,
              },
              property: {
                areaId: areaId,
              },
            },
            createdAt: {
              gte: startOfMonth,
              lte: endOfMonth,
            },
          },
        });

        const monthName = startOfMonth.toLocaleString('default', { month: 'short' });
        const year = startOfMonth.getFullYear();

        monthlyRevenue.unshift({
          month: `${monthName} ${year}`,
          revenue: monthRevenue._sum.amount || 0,
          monthNumber: startOfMonth.getMonth(),
          year: year,
        });
      }

      return monthlyRevenue;
    } catch (error) {
      throw error;
    }
  }
}

export { DashboardRepository };
