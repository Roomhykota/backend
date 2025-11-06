import { TenantRepository } from '../repository/index.js';

class TenantService {
  constructor() {
    this.tenantRepository = new TenantRepository();
  }
  async createTenant(data) {
    try {
      const result = await this.tenantRepository.create(data);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async updateTenant(id, data) {
    try {
      const result = await this.tenantRepository.updateTenant(id, data);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getTenant(id) {
    try {
      const result = await this.tenantRepository.getById(id);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAllTenants(filterQueries, paginationQueries, roleId, userId) {
    try {
      const { searchText, ...filterData } = filterQueries;

      const filterConditions = [];

      // Handle search text for registered tenants (users with TENANT role)
      if (searchText) {
        filterConditions.push({
          OR: [
            {
              firstName: {
                contains: searchText,
                mode: 'insensitive',
              },
            },
            {
              lastName: {
                contains: searchText,
                mode: 'insensitive',
              },
            },
            {
              email: {
                contains: searchText,
                mode: 'insensitive',
              },
            },
            {
              phone: {
                contains: searchText,
                mode: 'insensitive',
              },
            }
            
          ],
        });
      }

      // Handle other filters
      if (Object.keys(filterData).length > 0) {
        const andConditions = [];
        for (const [key, value] of Object.entries(filterData)) {
          if (value !== undefined && value !== null && value !== '') {
            andConditions.push({
              [key]: {
                equals: value,
              },
            });
          }
        }
        if (andConditions.length > 0) {
          filterConditions.push({
            AND: andConditions,
          });
        }
      }

      const filterOptions = filterConditions.length > 0 ? { AND: filterConditions } : {};

      const paginationOptions = {};

      paginationOptions['sortBy'] = paginationQueries.sortBy || 'createdAt';
      paginationOptions['sortOrder'] = paginationQueries.sortOrder || 'desc';
      const page = parseInt(paginationQueries.page) || 1;
      paginationOptions['limit'] = parseInt(paginationQueries.limit) || 10;
      paginationOptions['skip'] = (page - 1) * paginationOptions['limit'];

      const result = await this.tenantRepository.getAll(filterOptions, paginationOptions, roleId, userId);
      return result;
    } catch (error) {
      throw error;
    }
  }

  // New method for Tenant Records (RoomTenants)
  async getAllTenantRecords(filterQueries, paginationQueries, roleId, userId) {
    try {
      const { searchText, ...filterData } = filterQueries;

      const filterConditions = [];

      // Handle search text for tenant records (RoomTenants)
      if (searchText) {
        filterConditions.push({
          OR: [
            {
              tenant: {
                OR: [
                  {
                    firstName: {
                      contains: searchText,
                      mode: 'insensitive',
                    },
                  },
                  {
                    lastName: {
                      contains: searchText,
                      mode: 'insensitive',
                    },
                  },
                  {
                    email: {
                      contains: searchText,
                      mode: 'insensitive',
                    },
                  },
                  {
                    phone: {
                      contains: searchText,
                      mode: 'insensitive',
                    },
                  },
                ],
              },
            },
          ],
        });
      }

      // Handle other filters
      if (Object.keys(filterData).length > 0) {
        const andConditions = [];
        for (const [key, value] of Object.entries(filterData)) {
          if (value !== undefined && value !== null && value !== '') {
            andConditions.push({
              [key]: {
                equals: value,
              },
            });
          }
        }
        if (andConditions.length > 0) {
          filterConditions.push({
            AND: andConditions,
          });
        }
      }

      const filterOptions = filterConditions.length > 0 ? { AND: filterConditions } : {};

      const paginationOptions = {};

      paginationOptions['sortBy'] = paginationQueries.sortBy || 'createdAt';
      paginationOptions['sortOrder'] = paginationQueries.sortOrder || 'desc';
      const page = parseInt(paginationQueries.page) || 1;
      paginationOptions['limit'] = parseInt(paginationQueries.limit) || 10;
      paginationOptions['skip'] = (page - 1) * paginationOptions['limit'];

      const result = await this.tenantRepository.getAllRecords(filterOptions, paginationOptions, roleId, userId);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async deleteTenant(id) {
    try {
      const response = await this.tenantRepository.delete(id);
      return response;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get a single tenant record by ID
   * @param {string} id - The tenant record ID
   * @returns {Promise<Object>} Tenant record with all related data
   */
  async getTenantRecord(id) {
    try {
      const result = await this.tenantRepository.getTenantRecord(id);
      return result;
    } catch (error) {
      throw error;
    }
  }

  //   async getLastTenant() {
  //     try {
  //       const result = await this.tenantRepository.getLastClient();
  //       return result;
  //     } catch (error) {
  //       throw error;
  //     }
  //   }
}

export default TenantService;
