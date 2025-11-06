import { Cloudinary } from '../config/cloudinary-config.js';
import { FileUpload } from '../middlewares/index.js';
import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';
import RolePermissionRepository from './role-permission-repository.js';
const rolePermissionService = new RolePermissionRepository();

class PropertyRepository extends CrudRepository {
  constructor() {
    super(prisma.property);
  }

  async findBy(data) {
    try {
      const response = await prisma.property.findUnique({
        where: data,
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async getProperty(id) {
    try {
      const response = await prisma.property.findUnique({
        where: {
          id,
        },
        include: {
          amenities: true,
          thumbnail: true,
          images: true,
          city: true,
          area: true,
          nearbyPlaces: true,
          roomTypeImages: {
            include: {
              picture: true,
            },
          },
          owners: {
            include: {
              image: true,
              adharCard: true,
              panCard: true,
            },
          },
        },
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async getPropertyBySlug(slug) {
    try {
      const response = await prisma.property.findUnique({
        where: { slug },
        include: {
          reviews: true,
          amenities: true,
          thumbnail: true,
          images: true,
          city: true,
          area: true,
          nearbyPlaces: true,
          roomTypeImages: {
            include: {
              picture: true,
            },
          },
          owners: {
            select: {
              email: true,
              lastName: true,
              firstName: true,
              phone: true,
            },
          },
        },
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async create(data) {
    const { city, area, ...rest } = data;
    try {
      const response = await prisma.property.create({
        data: {
          ...rest,
          cityId: city,
          areaId: area,
          pricePerWithoutDiscount: parseFloat(data.pricePerWithoutDiscount),
          pricePerWithDiscount: parseFloat(data.pricePerWithDiscount),
          amenities: {
            connect: data.amenities.length && data.amenities.map((id) => ({ id })),
          },
          images: {
            connect: data.images,
          },
        },
        include: {
          amenities: true,
          thumbnail: true,
          images: true,
        },
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async updatePropertyInfo(id, data) {
    try {
      // Destructure the data to separate city and area IDs
      const { city, area, amenities, ...propertyData } = data;
      // first disconnect all existing amenities
      await prisma.property.update({
        where: { id },
        data: {
          amenities: { set: [] },
        },
      });

      // Prepare the update data
      const updateData = {
        ...propertyData,
        cityId: typeof city === 'string' ? city : city.id, // Direct ID assignment
        areaId: typeof area === 'string' ? area : area.id, // Direct ID assignment
        amenities: {
          connect: amenities.map((amenity) => ({ id: amenity })), // Connect new amenities
        },
        latitude: propertyData.latitude,
        longitude: propertyData.longitude,
        pricePerWithoutDiscount: parseFloat(propertyData.pricePerWithoutDiscount),
        pricePerWithDiscount: parseFloat(propertyData.pricePerWithDiscount),
      };

      const response = await prisma.property.update({
        where: { id },
        data: updateData,
        include: {
          amenities: true,
          thumbnail: true,
          images: true,
          city: true,
          area: true,
        },
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async updatePropertyImages(id, data) {
    try {
      const { imageFiles, imageToBeDeleted, thumbnailFile } = data;
      
      // Validate that at least one change is being made
      if (!thumbnailFile && (!imageFiles || imageFiles.length === 0) && (!imageToBeDeleted || imageToBeDeleted.length === 0)) {
        throw new Error('No changes detected. At least one change must be made: thumbnail, new images, or images to delete.');
      }

      const existingProperty = await prisma.property.findUnique({
        where: { id },
        include: {
          thumbnail: true,
          images: true,
        },
      });

      if (!existingProperty) throw new Error('Property not found');

      // Handle new image uploads
      let newImageIds = [];
      let thumbnailUpdate = {};

      if (thumbnailFile) {
        // Delete old thumbnail if exists
        if (existingProperty.thumbnail) {
          await Cloudinary.uploader.destroy(existingProperty.thumbnail.publicId);
          await prisma.picture.delete({ where: { id: existingProperty.thumbnailId } });
        }

        // Upload new thumbnail
        const [uploadedThumbnail] = await FileUpload.uploadFilesToCloudinary([thumbnailFile], `properties/${existingProperty.slug}/thumbnail`);

        // Create thumbnail record
        const thumbnailPicture = await prisma.picture.create({
          data: {
            assetId: uploadedThumbnail.asset_id,
            publicId: uploadedThumbnail.public_id,
            secureUrl: uploadedThumbnail.secure_url,
            format: uploadedThumbnail.format,
            width: uploadedThumbnail.width,
            height: uploadedThumbnail.height,
            resourceType: uploadedThumbnail.resource_type,
          },
        });

        thumbnailUpdate = { thumbnailId: thumbnailPicture.id };
      }

      if (imageFiles?.length) {
        const uploadedImages = await FileUpload.uploadFilesToCloudinary(imageFiles, `properties/${existingProperty.slug}/images`);

        const newPictures = await Promise.all(
          uploadedImages.map((image) =>
            prisma.picture.create({
              data: {
                assetId: image.asset_id,
                publicId: image.public_id,
                secureUrl: image.secure_url,
                format: image.format,
                width: image.width,
                height: image.height,
                resourceType: image.resource_type,
              },
            }),
          ),
        );

        newImageIds = newPictures.map((pic) => ({ id: pic.id }));
      }

      // Handle image deletions
      if (imageToBeDeleted?.length > 0) {
        for (const imageId of imageToBeDeleted) {
          const image = await prisma.picture.findUnique({ where: { id: imageId } });
          if (image) {
            await Cloudinary.uploader.destroy(image.publicId);
            await prisma.picture.delete({ where: { id: imageId } });
          }
        }
      }

      // Update property
      const result = await prisma.property.update({
        where: { id },
        data: {
          ...thumbnailUpdate,
          images: {
            ...(imageToBeDeleted?.length > 0 && { disconnect: imageToBeDeleted.map((id) => ({ id })) }),
            ...(newImageIds.length > 0 && { connect: newImageIds }),
          },
        },
        include: {
          thumbnail: true,
          images: true,
        },
      });

      return result;
    } catch (error) {
      console.error('Property image update failed:', error);
      throw new Error(`Failed to update property images: ${error.message}`);
    }
  }

  async updateStatus(propertyId, status) {
    try {
      const result = await prisma.property.update({
        where: { id: propertyId },
        data: {
          status: status,
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }
  async getFilteredProperties(filters, pagination) {
    try {
      const { skip, limit, sortBy } = pagination;

      const where = {
        AND: [...filters],
        status: 'APPROVED',
      };
      // ...(amenityFilter && { amenities: amenityFilter }),

      const total = await prisma.property.count({ where });

      const result = await prisma.property.findMany({
        where,
        include: {
          reviews: true,
          amenities: true,
          city: true,
          area: true,
          images: true,
          thumbnail: true,
          nearbyPlaces: true,
          roomTypeImages: {
            include: {
              picture: true,
            },
          },
          owners: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
        },
        orderBy: {
          pricePerWithDiscount: sortBy,
        },
        skip,
        take: limit,
      });

      return {
        totalResults: total,
        totalPages: Math.ceil(total / limit),
        currentPage: skip / limit + 1,
        data: result,
      };
    } catch (error) {
      throw error;
    }
  }

  async getAllPropertiesForWeb(filters, pagination) {
    try {
      const result = await prisma.property.findMany({
        where: { ...filters, status: 'APPROVED' },
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: {
          [pagination.sortBy]: pagination.sortOrder,
        },
        include: {
          amenities: true,
          images: true,
          thumbnail: true,
          city: true,
          area: true,
          nearbyPlaces: true,
          roomTypeImages: {
            include: {
              picture: true,
            },
          },
          owners: {
            select: {
              email: true,
              lastName: true,
              firstName: true,
              phone: true,
            },
          },
        },
      });
      const total = await prisma.property.count({ where: filters });
      console.log('total----', total);
      return {
        totalDocuments: total,
        currentPage: pagination.skip / pagination.limit + 1,
        totalPages: Math.ceil(total / pagination.limit),
        result,
      };
    } catch (error) {
      console.log('getAllPropertiesForWeb error----', error);
      throw error;
    }
  }

  async getAllPropertiesForAdmin(filters, pagination, userId, roleId) {
    try {
      // if user is super admin then show all properties
      // if user is property owner then show only properties of that user
      // if user is city manager or area manager then show only properties of that city or area

      const role = await rolePermissionService.getRole(roleId);
      const roleName = role.name;

      if (roleName === 'PROPERTY_OWNER' && userId) {
        filters.ownerId = userId;
      } else if (roleName === 'CITY_MANAGER' && userId) {
        const cityManager = await prisma.user.findUnique({
          where: { id: userId },
          include: {
            location: true,
          },
        });
        filters.cityId = cityManager.locationId;
      } else if (roleName === 'AREA_MANAGER' && userId) {
        const areaManager = await prisma.user.findUnique({
          where: { id: userId },
          include: {
            location: true,
          },
        });
        filters.areaId = areaManager.locationId;
      }

      const result = await prisma.property.findMany({
        where: { ...filters },
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: {
          [pagination.sortBy]: pagination.sortOrder,
        },
        include: {
          amenities: true,
          images: true,
          thumbnail: true,
          nearbyPlaces: true,
          roomTypeImages: {
            include: {
              picture: true,
            },
          },
          rooms: {
            select: {
              id: true,
              description: true,
              status: true,
              floor: true,
              roomNumber: true,
              capacity: true,
              rent: true,
              type: true,
              roomTenants: {
                select: {
                  id: true,
                  tenantId: true,
                  roomId: true,
                  startDate: true,
                  rentAmount: true,
                  depositAmount: true,
                  status: true,
                  tenant: {
                    select: {
                      id: true,
                      firstName: true,
                      lastName: true,
                      email: true,
                      phone: true,
                    },
                  },
                },
              },
            },
          },
          city: true,
          area: true,
          owners: {
            select: {
              email: true,
              lastName: true,
              firstName: true,
              phone: true,
            },
          },
        },
      });
      const total = await prisma.property.count({ where: filters });

      return {
        totalDocuments: total,
        currentPage: pagination.skip / pagination.limit + 1,
        totalPages: Math.ceil(total / pagination.limit),
        result,
      };
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async getAllPropertiesForQuoteRequest(where) {
    try {
      const result = await prisma.property.findMany({
        where,
        include: {
          amenities: true,
          images: true,
          thumbnail: true,
          city: true,
          area: true,
          nearbyPlaces: true,
          roomTypeImages: {
            include: {
              picture: true,
            },
          },
        },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async deleteProperty(id) {
    try {
      const result = await prisma.property.delete({
        where: { id },
      });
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
      const response = await prisma.property.findFirst({
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          slug: true,
        },
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all properties for admin panel (simplified version)
   */
  async getAllPropertiesForAdminPanel(filters = {}, pagination = {}) {
    try {
      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = pagination;
      const { searchText = '', status } = filters;

      const skip = (page - 1) * limit;

      // Build where clause
      const where = {};

      // Search filter
      if (searchText) {
        where.OR = [
          { name: { contains: searchText, mode: 'insensitive' } },
          { address: { contains: searchText, mode: 'insensitive' } },
          { description: { contains: searchText, mode: 'insensitive' } },
        ];
      }

      // Status filter
      if (status) {
        where.status = status;
      }

      // Get total count
      const total = await prisma.property.count({ where });

      // Get properties with pagination
      const properties = await prisma.property.findMany({
        where,
        include: {
          thumbnail: true,
          city: true,
          area: true,
          amenities: true,
          nearbyPlaces: true,
          roomTypeImages: {
            include: {
              picture: true,
            },
          },
          owners: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          _count: {
            select: {
              rooms: true,
              reviews: true,
            },
          },
        },
        orderBy: {
          [sortBy]: sortOrder,
        },
        skip,
        take: parseInt(limit),
      });

      const totalPages = Math.ceil(total / limit);

      return {
        data: properties,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      throw error;
    }
  }

  async updateStatus(id, status) {
    try {
      const isExist = await this.findBy({ id: id });
      if (!isExist) {
        throw new Error('Property not found');
      }

      const result = await prisma.property.update({
        where: { id: id },
        data: {
          status: status,
        },
      });

      return result;
    } catch (error) {
      throw error;
    }
  }
}

export { PropertyRepository };
