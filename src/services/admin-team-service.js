import AdminTeamRepository from "../repository/admin-team-repository.js";

class AdminTeamService {
  constructor() {
    this.userRepository = new AdminTeamRepository();
  }
  async createUser(data) {
    try {
      const user = await this.userRepository.create(data);
      return user;
    } catch (error) {
      throw error;
    }
  }

  async getUser(id) {
    try {
      const user = await this.userRepository.getById(id);
      return user;
    } catch (error) {
      throw error;
    }
  }

  async getAllUsers(filterQueries, paginationQueries) {
    try {
      const { searchText, ...filterData } = filterQueries;

      const filterConditions = [];

      if (searchText) {
        filterConditions.push({
          OR: ["firstName", "lastName", "phone"].map((field) => ({
            [field]: {
              contains: searchText,
              mode: "insensitive",
            },
          })),
        });
      }

      if (Object.keys(filterData).length > 0) {
        filterConditions.push({
          AND: Object.keys(filterData).map((key) => {
            return {
              [key]: {
                equals: filterData[key],
              },
            };
          }),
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

      const result = await this.userRepository.getAll(
        filterOptions,
        paginationOptions
      );
      return result;
    } catch (error) {
      throw error;
    }
  }

  async deleteUser(id) {
    try {
      const response = await this.userRepository.delete(id);
      return response;
    } catch (error) {
      throw error;
    }
  }
}

export default AdminTeamService;
