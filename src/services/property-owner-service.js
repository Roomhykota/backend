import PropertyOwnerRepository from "../repository/property-owner-repository.js";

class PropertyOwnerService {
  constructor() {
    this.propertyOwnerRepository = new PropertyOwnerRepository();
  }
  async createPropertyOwner(data) {
    try {
      const result = await this.propertyOwnerRepository.createPropertyOwner(data);
      return result;
    } catch (error) {
      throw error;
    }
  }

  // update property owner like code from create property owner
  async updatePropertyOwner(id, data) {
    try {
      const result = await this.propertyOwnerRepository.updatePropertyOwner(id, data);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getOwner(id) {
    try {
      const result = await this.propertyOwnerRepository.getById(id);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllOwners(filterQueries, paginationQueries, userId, roleId) {
    try {
      const { searchText, ...filterData } = filterQueries;

      const filterConditions = [];

      if (searchText) {
        filterConditions.push({
          OR: ["firstName", "lastName", "email", "phone"].map((field) => ({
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

      const filterOptions = filterConditions.length > 0 ? { AND: filterConditions } : {};

      const paginationOptions = {};

      paginationOptions["sortBy"] = paginationQueries.sortBy || "createdAt";
      paginationOptions["sortOrder"] = paginationQueries.sortOrder || "desc";
      const page = parseInt(paginationQueries.page) || 1;
      paginationOptions["limit"] = parseInt(paginationQueries.limit) || 10;
      paginationOptions["skip"] = (page - 1) * paginationOptions["limit"];

      // Pass userId and roleId to the repository for location-based filtering
      const result = await this.propertyOwnerRepository.getAllOwners(filterOptions, paginationOptions, userId, roleId);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async deletePropertyOwner(id) {
    try {
      const response = await this.propertyOwnerRepository.delete(id);
      return response;
    } catch (error) {
      throw error;
    }
  }

  async getLastClient() {
    try {
      const result = await this.propertyOwnerRepository.getLastClient();
      return result;
    } catch (error) {
      throw error;
    }
  }
}

export default PropertyOwnerService;
