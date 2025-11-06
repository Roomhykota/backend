import MaintenanceRepository from "../repository/maintenance-repository.js";

class MaintenanceService {
  constructor() {
    this.maintenanceRepository = new MaintenanceRepository();
  }
  async createMaintenance(data) {
    try {
      const result = await this.maintenanceRepository.create(data);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getMaintenance(id) {
    try {
      const result = await this.maintenanceRepository.getById(id);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllMaintenances(filterQueries, paginationQueries) {
    try {
      const { searchText, ...filterData } = filterQueries;

      const filterConditions = [];

      if (searchText) {
        filterConditions.push({
          OR: ["title", "reason"].map((field) => ({
            User: {
              [field]: {
                contains: searchText,
                mode: "insensitive",
              },
            },
          })),
        });
      }

      const { startDate, endDate } = filterData;

      if (startDate && endDate) {
        filterConditions.push({
          createdAt: {
            gte: new Date(startDate),
            lte: new Date(endDate),
          },
        });
      }

      const filterOptions =
        filterConditions.length > 0 ? { AND: filterConditions } : {};

      const paginationOptions = {};

      paginationOptions["sortBy"] = paginationQueries.sortBy || "createdAt";
      paginationOptions["sortOrder"] = paginationQueries.sortOrder || "desc";
      const page = parseInt(paginationQueries.page) || 1;
      paginationOptions["limit"] = parseInt(paginationQueries.limit) || 10;
      paginationOptions["skip"] = (page - 1) * paginationOptions["limit"];

      const result = await this.maintenanceRepository.getAll(
        filterOptions,
        paginationOptions
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async deleteMaintenance(id) {
    try {
      const response = await this.maintenanceRepository.delete(id);
      return response;
    } catch (error) {
      throw error;
    }
  }

  async updateMaintenanceStatus(id, role, status) {
    try {
      const response = await this.maintenanceRepository.updateStatus(
        id,
        role,
        status
      );
      return response;
    } catch (error) {
      throw error;
    }
  }
}

export default MaintenanceService;
