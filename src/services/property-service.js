import { PropertyRepository } from '../repository/index.js';
import { LocationRepository } from '../repository/location-repository.js';
// import { sendEmail } from "../utils/Email/email.js";

class PropertyService {
  constructor() {
    this.propertyRepository = new PropertyRepository();
    this.locationRepository = new LocationRepository();
  }

  async createProperty(data) {
    try {
      const property = await this.propertyRepository.create(data);
      return property;
    } catch (error) {
      throw error;
    }
  }

  // update
  async updatePropertyInfo(id, data) {
    try {
      const updatedProperty = await this.propertyRepository.updatePropertyInfo(id, data);
      return updatedProperty;
    } catch (error) {
      throw error;
    }
  }

  async updatePropertyImage(propertyId, { thumbnailFile, imageFiles, imageToBeDeleted }) {
    try {
      // Validate that at least one change is being made
      if (!thumbnailFile && (!imageFiles || imageFiles.length === 0) && (!imageToBeDeleted || imageToBeDeleted.length === 0)) {
        throw new Error('No changes detected. At least one change must be made: thumbnail, new images, or images to delete.');
      }

      const updatedProperty = await this.propertyRepository.updatePropertyImages(propertyId, {
        thumbnailFile,
        imageFiles,
        imageToBeDeleted,
      });
      return updatedProperty;
    } catch (error) {
      throw error;
    }
  }

  async getProperty(id) {
    try {
      const property = await this.propertyRepository.getProperty(id);
      return property;
    } catch (error) {
      throw error;
    }
  }

  async getPropertyBySlug(slug) {
    try {
      const property = await this.propertyRepository.getPropertyBySlug(slug);
      return property;
    } catch (error) {
      throw error;
    }
  }
  async getFilteredProperties(filterData) {
    try {
      const {
        minPrice,
        maxPrice,
        gender,
        amenities,
        sortBy,
        page,
        limit,
        type,
        occupancy,
        roomType,
        minRent,
        maxRent,
        furnishing,
        region,
        searchText
      } = filterData;

      let filters = [];
      const parsePath = async (path) => {
        if (path.length >= 1) {
          const cityRecord = await this.locationRepository.getCityByName(path[0]);
          if (!cityRecord) throw new Error("City not found");
          filters.push({ cityId: cityRecord.id });

          if (path.length >= 2) {
            const areaRecord = await this.locationRepository.getAreaByName(path[1]);
            if (!areaRecord) throw new Error("Area not found");
            filters.push({ areaId: areaRecord.id });
          }
        }
      };

      if (searchText) {
        const searchParts = searchText.split("/");
        await parsePath(searchParts);
      } else if (filterData.route && filterData.route !== "our-properties") {
        const routeParts = filterData.route.split("/");
        await parsePath(routeParts);
      }

      // 1. Search text filter (name, description, address)
      if (searchText && !searchText.includes('/')) {
        filters.push({
          OR: [
            { name: { contains: searchText, mode: 'insensitive' } },
            { description: { contains: searchText, mode: 'insensitive' } },
            { address: { contains: searchText, mode: 'insensitive' } },
            { region: { contains: searchText, mode: 'insensitive' } }
          ]
        });
      }

      // 2. Gender filter
      if (gender && gender.length > 0) {
        filters.push({ gender: { in: gender, mode: "insensitive" } })
      }

      // 3. Price filter (general property price)
      if (minPrice || maxPrice) {
        const priceFilter = {};
        if (minPrice) priceFilter.gte = parseFloat(minPrice);
        if (maxPrice) priceFilter.lte = parseFloat(maxPrice);

        filters.push({
          pricePerWithDiscount: priceFilter,
        });
      }

      // 4. Room type specific rent filter
      if (minRent || maxRent) {
        const rentFilter = {};
        if (minRent) rentFilter.gte = parseFloat(minRent);
        if (maxRent) rentFilter.lte = parseFloat(maxRent);

        // Filter by room type rent if roomType is specified
        if (roomType) {
          switch (roomType.toUpperCase()) {
            case 'SINGLE_BED':
              filters.push({
                OR: [
                  { singleBedRentWithDiscount: rentFilter },
                  { singleBedRentWithoutDiscount: rentFilter }
                ]
              });
              break;
            case 'DOUBLE_BED':
              filters.push({
                OR: [
                  { doubleBedRentWithDiscount: rentFilter },
                  { doubleBedRentWithoutDiscount: rentFilter }
                ]
              });
              break;
            case 'BALCONY':
              filters.push({
                OR: [
                  { balconyRentWithDiscount: rentFilter },
                  { balconyRentWithoutDiscount: rentFilter }
                ]
              });
              break;
          }
        } else {
          // If no specific room type, check all rent fields
          filters.push({
            OR: [
              { singleBedRentWithDiscount: rentFilter },
              { singleBedRentWithoutDiscount: rentFilter },
              { doubleBedRentWithDiscount: rentFilter },
              { doubleBedRentWithoutDiscount: rentFilter },
              { balconyRentWithDiscount: rentFilter },
              { balconyRentWithoutDiscount: rentFilter }
            ]
          });
        }
      }

      // 5. Amenities filter
      let amenityFilter = undefined;
      if (amenities && amenities.length > 0) {
        const amenityList = amenities;
        amenityFilter = {
          some: {
            name: {
              in: amenityList,
              mode: "insensitive",
            },
          },
        };
      }
      if (amenityFilter) {
        filters.push({
          amenities: amenityFilter,
        });
      }

      // 6. Room type filter (propertyRoomTypes)
      if (roomType && roomType.length > 0) {
        filters.push({
          propertyRoomTypes: {
            has: roomType.toUpperCase(),
          },
        });
      }

      // 7. Occupancy filter (legacy support)
      if (occupancy && occupancy.length > 0) {
        filters.push({
          propertyRoomTypes: {
            hasSome: occupancy,
          },
        });
      }

      // 8. Property type filter
      if (type && type.length > 0) {
        filters.push({ type: { in: type, mode: "insensitive" } })
      }

      // 9. Furnishing filter
      if (furnishing && furnishing.length > 0) {
        filters.push({ furnishing: { in: furnishing, mode: "insensitive" } })
      }

      // 10. Region filter
      if (region && region.length > 0) {
        filters.push({ region: { in: region, mode: "insensitive" } })
      }

      const pagination = {
        skip: (parseInt(page) - 1) * parseInt(limit),
        limit: parseInt(limit),
        sortBy: sortBy === "asc" ? "asc" : "desc",
      };

      return await this.propertyRepository.getFilteredProperties(
        filters,
        pagination,
      );
    } catch (error) {
      throw error;
    }
  }


  async getAllPropertiesForWeb(filterQueries, paginationQueries) {
    try {
      const { searchText, ...filterData } = filterQueries;
      let newFilterData = {};
      if (filterData.city) {
        const city = await this.locationRepository.getCityByName(filterData.city);
        if (!city) {
          throw new Error('City not found');
        }
        newFilterData.cityId = city.id;
      }
      if (filterData.area) {
        const area = await this.locationRepository.getAreaByName(filterData.area);
        if (!area) {
          throw new Error('Area not found');
        }
        newFilterData.areaId = area.id;
      }

      const filterConditions = [];

      if (searchText) {
        filterConditions.push({
          OR: ['name', 'region', 'city'].map((field) => ({
            [field]: {
              contains: searchText,
              mode: 'insensitive',
            },
          })),
        });
      }

      if (Object.keys(newFilterData).length > 0) {
        filterConditions.push({
          AND: Object.keys(newFilterData).map((key) => {
            return {
              [key]: {
                equals: newFilterData[key],
              },
            };
          }),
        });
      }

      const filterOptions = filterConditions.length > 0 ? { AND: filterConditions } : {};

      const paginationOptions = {};

      paginationOptions['sortBy'] = paginationQueries.sortBy || 'createdAt';
      paginationOptions['sortOrder'] = paginationQueries.sortOrder || 'desc';
      const page = parseInt(paginationQueries.page) || 1;
      paginationOptions['limit'] = parseInt(paginationQueries.limit) || 10;
      paginationOptions['skip'] = (page - 1) * paginationOptions['limit'];

      const properties = await this.propertyRepository.getAllPropertiesForWeb(filterOptions, paginationOptions);
      return properties;
    } catch (error) {
      throw error;
    }
  }

  async getAllPropertiesForQuoteRequest(whereClause) {
    try {
      const properties = await this.propertyRepository.getAllPropertiesForQuoteRequest(whereClause);
      return properties;
    } catch (error) {
      throw error;
    }
  }

  async getAllPropertiesForAdmin(filterQueries, paginationQueries, userId, roleId) {
    try {
      const { searchText, ...filterData } = filterQueries;

      const filterConditions = [];

      if (searchText) {
        filterConditions.push({
          OR: [
            {
              name: {
                contains: searchText,
                mode: 'insensitive',
              },
            },
            {
              city: {
                name: {
                  contains: searchText,
                  mode: 'insensitive',
                },
              },
            },
          ],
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

      paginationOptions['sortBy'] = paginationQueries.sortBy || 'createdAt';
      paginationOptions['sortOrder'] = paginationQueries.sortOrder || 'desc';
      const page = parseInt(paginationQueries.page) || 1;
      paginationOptions['limit'] = parseInt(paginationQueries.limit) || 10;
      paginationOptions['skip'] = (page - 1) * paginationOptions['limit'];

      const properties = await this.propertyRepository.getAllPropertiesForAdmin(filterOptions, paginationOptions, userId, roleId);
      return properties;
    } catch (error) {
      throw error;
    }
  }

  async updateProperty(id, data) {
    try {
      const updatedProperty = await this.propertyRepository.update(id, data);
      return updatedProperty;
    } catch (error) {
      throw error;
    }
  }

  async deleteProperty(id) {
    try {
      const result = await this.propertyRepository.deleteProperty(id);
      return result;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get latest property for ID generation
   */
  async getLatestProperty() {
    try {
      const property = await this.propertyRepository.getLatestProperty();
      return property;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all properties for admin panel (simplified version)
   */
  async getAllPropertiesForAdminPanel(filterQueries = {}, paginationQueries = {}) {
    try {
      const properties = await this.propertyRepository.getAllPropertiesForAdminPanel(filterQueries, paginationQueries);
      return properties;
    } catch (error) {
      throw error;
    }
  }

  async updateStatus(id, status) {
    try {
      const properties = await this.propertyRepository.updateStatus(id, status);
      return properties;
    } catch (error) {
      throw error;
    }
  }

  // async sendPropertyResponseEmail(propertyId, responseMessage) {
  //     try {
  //         const property = await this.getPropertyById(propertyId);
  //         if (!property) {
  //             throw new Error("Property not found");
  //         }

  //         const emailContent = `<p>Hello ${property.name},</p><p>${responseMessage}</p>`;
  //         await sendEmail(property.email, "Property Response", emailContent);
  //     } catch (error) {
  //         throw error;
  //     }
  // }
}

export default PropertyService;
