import { DashboardRepository } from "../repository/index.js";

class DashboardService {
  constructor() {
    this.dashboardRepository = new DashboardRepository();
  }

  async getDashboardStats() {
    try {
      // Fetch all stats in parallel for better performance
      const [totalRevenue, totalStaff, totalProperties, vacantProperties, totalRooms, vacantRooms, totalTenants] = await Promise.all([
        this.dashboardRepository.getTotalRevenue(),
        this.dashboardRepository.getTotalStaff(),
        this.dashboardRepository.getTotalProperties(),
        this.dashboardRepository.getVacantProperties(),
        this.dashboardRepository.getTotalRooms(),
        this.dashboardRepository.getVacantRooms(),
        this.dashboardRepository.getTotalTenants(),
      ]);

      return {
        totalRevenue,
        totalStaff,
        totalTenants,
        totalProperties,
        vacantProperties,
        occupiedProperties: totalProperties - vacantProperties,
        propertyOccupancyRate: totalProperties > 0 ? (((totalProperties - vacantProperties) / totalProperties) * 100).toFixed(2) + "%" : "0%",
        totalRooms,
        vacantRooms,
        occupiedRooms: totalRooms - vacantRooms,
        roomOccupancyRate: totalRooms > 0 ? (((totalRooms - vacantRooms) / totalRooms) * 100).toFixed(2) + "%" : "0%",
      };
    } catch (error) {
      throw error;
    }
  }

  async getPropertyOwnerDashboard(ownerId) {
    try {
      // Fetch all property owner stats in parallel for better performance
      const [stats, recentTransactions, monthlyRevenue] = await Promise.all([
        this.dashboardRepository.getPropertyOwnerStats(ownerId),
        this.dashboardRepository.getPropertyOwnerRecentTransactions(ownerId, 10),
        this.dashboardRepository.getPropertyOwnerMonthlyRevenue(ownerId, 12),
      ]);

      return {
        stats,
        recentTransactions,
        monthlyRevenue,
      };
    } catch (error) {
      throw error;
    }
  }

  // Super Admin Dashboard
  async getSuperAdminDashboard() {
    try {
      // Fetch all super admin stats in parallel for better performance
      const [stats, recentTransactions, monthlyRevenue] = await Promise.all([
        this.dashboardRepository.getSuperAdminStats(),
        this.dashboardRepository.getSuperAdminRecentTransactions(10),
        this.dashboardRepository.getSuperAdminMonthlyRevenue(12),
      ]);

      return {
        stats,
        recentTransactions,
        monthlyRevenue,
      };
    } catch (error) {
      throw error;
    }
  }

  // City Manager Dashboard
  async getCityManagerDashboard(cityId) {
    try {
      // Fetch all city manager stats in parallel for better performance
      const [stats, recentTransactions, monthlyRevenue] = await Promise.all([
        this.dashboardRepository.getCityManagerStats(cityId),
        // this.dashboardRepository.getCityManagerRecentTransactions(cityId, 10),
        // this.dashboardRepository.getCityManagerMonthlyRevenue(cityId, 12),
      ]);

      return {
        stats,
        recentTransactions,
        monthlyRevenue,
      };
    } catch (error) {
      throw error;
    }
  }

  // Area Manager Dashboard
  async getAreaManagerDashboard(areaId) {
    try {
      // Fetch all area manager stats in parallel for better performance
      const [stats, recentTransactions, monthlyRevenue] = await Promise.all([
        this.dashboardRepository.getAreaManagerStats(areaId),
        // this.dashboardRepository.getAreaManagerRecentTransactions(areaId, 10),
        // this.dashboardRepository.getAreaManagerMonthlyRevenue(areaId, 12),
      ]);

      return {
        stats,
        recentTransactions,
        monthlyRevenue,
      };
    } catch (error) {
      throw error;
    }
  }
}

export { DashboardService };
