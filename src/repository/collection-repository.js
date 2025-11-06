import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';

class CollectionRepository extends CrudRepository {
  constructor() {
    super(prisma.collection);
  }

  /**
   * Create a new collection with properties
   */
  async createCollection(data) {
    try {
      const { properties, ...collectionData } = data;

      const collection = await prisma.collection.create({
        data: {
          ...collectionData,
          properties: properties
            ? {
                connect: properties.map((id) => ({ id })),
              }
            : undefined,
        },
        include: {
          properties: {
            include: {
              thumbnail: true,
              city: true,
              area: true,
              amenities: true,
            },
          },
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });

      return collection;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get collection by ID with properties
   */
  async getCollectionById(id) {
    try {
      const collection = await prisma.collection.findUnique({
        where: { id },
        include: {
          properties: {
            include: {
              thumbnail: true,
              city: true,
              area: true,
              amenities: true,
              owners: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });

      return collection;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all collections with pagination and filtering
   */
  async getAllCollections(filters = {}, pagination = {}) {
    try {
      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = pagination;
      const skip = (page - 1) * limit;

      const where = {};

      // Add filters
      if (filters.title) {
        where.title = {
          contains: filters.title,
          mode: 'insensitive',
        };
      }

      if (filters.createdBy) {
        where.createdBy = filters.createdBy;
      }

      if (filters.status) {
        where.status = filters.status;
      }

      if (filters.showOnHome) {
        where.showOnHome = filters.showOnHome;
      }

      if (filters.order !== undefined) {
        where.order = filters.order;
      }

      if (filters.category) {
        where.category = filters.category;
      }

      const [result, total] = await Promise.all([
        prisma.collection.findMany({
          where,
          include: {
            properties: {
              include: {
                thumbnail: true,
                images: true,
                city: true,
                area: true,
                amenities: true,
                owners: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true,
                    phone: true,
                  },
                },
              },
            },
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            _count: {
              select: {
                properties: true,
              },
            },
          },
          orderBy: {
            [sortBy]: sortOrder,
          },
          skip,
          take: limit,
        }),
        prisma.collection.count({ where }),
      ]);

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

  /**
   * Update collection with properties
   */
  async updateCollection(id, data) {
    try {
      const { properties, ...collectionData } = data;

      const collection = await prisma.collection.update({
        where: { id },
        data: {
          ...collectionData,
          properties: properties
            ? {
                set: [], // Clear existing connections
                connect: properties.map((propertyId) => ({ id: propertyId })),
              }
            : undefined,
        },
        include: {
          properties: {
            include: {
              thumbnail: true,
              city: true,
              area: true,
              amenities: true,
            },
          },
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });

      return collection;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete collection
   */
  async deleteCollection(id) {
    try {
      const collection = await prisma.collection.delete({
        where: { id },
        include: {
          properties: {
            include: {
              thumbnail: true,
            },
          },
        },
      });

      return collection;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get collections by creator
   */
  async getCollectionsByCreator(creatorId, pagination = {}) {
    try {
      const { page = 1, limit = 10 } = pagination;
      const skip = (page - 1) * limit;

      const [collections, total] = await Promise.all([
        prisma.collection.findMany({
          where: { createdBy: creatorId },
          include: {
            properties: {
              include: {
                thumbnail: true,
                city: true,
                area: true,
              },
            },
            _count: {
              select: {
                properties: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          skip,
          take: limit,
        }),
        prisma.collection.count({ where: { createdBy: creatorId } }),
      ]);

      return {
        data: collections,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Add properties to collection
   */
  async addPropertiesToCollection(collectionId, propertyIds) {
    try {
      const collection = await prisma.collection.update({
        where: { id: collectionId },
        data: {
          properties: {
            connect: propertyIds.map((id) => ({ id })),
          },
        },
        include: {
          properties: {
            include: {
              thumbnail: true,
              city: true,
              area: true,
            },
          },
        },
      });

      return collection;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Remove properties from collection
   */
  async removePropertiesFromCollection(collectionId, propertyIds) {
    try {
      const collection = await prisma.collection.update({
        where: { id: collectionId },
        data: {
          properties: {
            disconnect: propertyIds.map((id) => ({ id })),
          },
        },
        include: {
          properties: {
            include: {
              thumbnail: true,
              city: true,
              area: true,
            },
          },
        },
      });

      return collection;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get collection statistics
   */
  async getCollectionStats(filters = {}) {
    try {
      const where = {};

      // Add date filters
      if (filters.dateFrom || filters.dateTo) {
        where.createdAt = {};
        if (filters.dateFrom) {
          where.createdAt.gte = new Date(filters.dateFrom);
        }
        if (filters.dateTo) {
          where.createdAt.lte = new Date(filters.dateTo);
        }
      }

      // Add creator filter
      if (filters.createdBy) {
        where.createdBy = filters.createdBy;
      }

      // Get total collections
      const totalCollections = await prisma.collection.count({ where });

      // Get collections created today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const collectionsToday = await prisma.collection.count({
        where: {
          ...where,
          createdAt: {
            gte: today,
          },
        },
      });

      // Get collections created this week
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const collectionsThisWeek = await prisma.collection.count({
        where: {
          ...where,
          createdAt: {
            gte: weekAgo,
          },
        },
      });

      // Get collections created this month
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      const collectionsThisMonth = await prisma.collection.count({
        where: {
          ...where,
          createdAt: {
            gte: monthAgo,
          },
        },
      });

      // Get total properties in all collections
      const collectionsWithPropertyCounts = await prisma.collection.findMany({
        where,
        include: {
          _count: {
            select: {
              properties: true,
            },
          },
        },
      });

      const totalPropertiesInCollections = collectionsWithPropertyCounts.reduce((total, collection) => total + collection._count.properties, 0);

      // Get average properties per collection
      const averagePropertiesPerCollection = totalCollections > 0 ? totalPropertiesInCollections / totalCollections : 0;

      // Get collections by creator (top creators)
      const topCreators = await prisma.collection.groupBy({
        by: ['createdBy'],
        where,
        _count: {
          id: true,
        },
        orderBy: {
          _count: {
            id: 'desc',
          },
        },
        take: 5,
      });

      // Get creator details for top creators
      const creatorDetails = await Promise.all(
        topCreators.map(async (creator) => {
          const user = await prisma.user.findUnique({
            where: { id: creator.createdBy },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          });
          return {
            ...creator,
            creator: user,
          };
        }),
      );

      // Get recent collections
      const recentCollections = await prisma.collection.findMany({
        where,
        include: {
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          _count: {
            select: {
              properties: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: 5,
      });

      return {
        totalCollections,
        collectionsToday,
        collectionsThisWeek,
        collectionsThisMonth,
        totalPropertiesInCollections: totalPropertiesInCollections,
        averagePropertiesPerCollection: Math.round(averagePropertiesPerCollection * 100) / 100,
        topCreators: creatorDetails,
        recentCollections,
        growthRate: totalCollections > 0 ? (collectionsThisMonth / totalCollections) * 100 : 0,
      };
    } catch (error) {
      throw error;
    }
  }
}

export { CollectionRepository };
