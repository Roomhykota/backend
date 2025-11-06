import prisma from '../utils/database/connect.js';
import CrudRepository from './crud-repository.js';

class LocationRepository extends CrudRepository {
  constructor() {
    super(prisma.location);
  }
  async validateParentChild(parentId, locationType) {
    if (!parentId) {
      // Only cities can have no parent
      if (locationType !== 'CITY') {
        return { valid: false, error: `Locations of type ${locationType} must have a parent` };
      }
      return { valid: true };
    }

    // Check that parent exists
    const parent = await prisma.location.findUnique({
      where: { id: parentId },
    });

    if (!parent) {
      return { valid: false, error: `Parent location with ID ${parentId} not found` };
    }

    // Validate hierarchy
    const validHierarchy = {
      CITY: null, // Cities can't have parents
      AREA: 'CITY', // Areas must have cities as parents
      LOCALITY: 'AREA', // Localities must have areas as parents
      COLONY: 'LOCALITY', // Colonies must have localities as parents
    };

    if (validHierarchy[locationType] !== parent.type) {
      return {
        valid: false,
        error: `Locations of type ${locationType} must have parent of type ${validHierarchy[locationType]}, got ${parent.type}`,
      };
    }

    return { valid: true };
  }

  // CREATE API
  async createLocation(data) {
    try {
      // Validate parent-child relationship
      const validation = await this.validateParentChild(data.parentId, data.type);
      if (!validation.valid) {
        throw validation.error;
      }

      const location = await prisma.location.create({
        data,
        include: {
          parent: true,
          children: true,
          image: true,
          image2: true,
        },
      });

      return location;
    } catch (error) {
      throw error;
    }
  }

  // UPDATE API
  async updateLocation(data) {
    try {
      // Prevent changing the parent - that would require special validation
      if (data.parentId) {
        return {
          success: false,
          error: 'Changing parent relationships is not allowed. Create a new location instead.',
        };
      }

      const location = await prisma.location.update({
        where: { id: data.id },
        data,
        include: {
          parent: true,
          children: true,
          image: true,
          image2: true,
        },
      });

      return location;
    } catch (error) {
      throw error;
    }
  }

  // READ APIs
  async getLocationById(id, includeChildren = false) {
    try {
      const location = await prisma.location.findUnique({
        where: { id },
        include: {
          parent: true,
          children: includeChildren,
          image: true,
          image2: true,
        },
      });

      if (!location) {
        return { success: false, error: `Location with ID ${id} not found` };
      }

      return { success: true, data: location };
    } catch (error) {
      return { success: false, error: `Failed to get location: ${error.message}` };
    }
  }

  async getLocations(search, type, sort, skip, limit) {
    const where = {};
    if (type && type !== '') {
      where.type = type.toUpperCase();
    }
    if (search && search !== '') {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    try {
      const result = await prisma.location.findMany({
        where,
        include: {
          parent: true,
          children: true,
          image: true,
          image2: true,
        },
        orderBy: sort,
        skip,
        take: limit,
      });
      const total = await prisma.location.count({ where });
      return {
        totalDocuments: total,
        currentPage: skip / limit + 1,
        totalPages: Math.ceil(total / limit),
        result,
      };
    } catch (error) {
      throw error;
    }
  }
  async getLocationsForWeb(q, type, sort) {
    const where = {};
    where.type = 'AREA';
    // if (type && type !== "") {
    // }
    if (q.name && q.name !== '') {
      where.name = {
        contains: q.name,
        mode: 'insensitive',
      };
    }

    try {
      const result = await prisma.location.findMany({
        where,
        select: {
          name: true,
          slug: true,
          parent: {
            select: {
              name: true,
              slug: true,
            },
          },
        },
        orderBy: sort,
      });
      const total = await prisma.location.count({ where });
      return {
        totalDocuments: total,
        result,
      };
    } catch (error) {
      throw error;
    }
  }

  async getCitiesForWeb() {
    const locations = await prisma.location.findMany({
      where: {
        type: 'CITY',
        showInHome: true,
      },
      include: {
        image: true,
        image2: true,
        children: {
          include: {
            children: true,
          },
        },
      },
    });
    return locations;
  }

  async getLocationsByParentId(parentId) {
    try {
      const locations = await prisma.location.findMany({
        where: { parentId },
        include: {
          children: true,
        },
      });
      return { success: true, data: locations };
    } catch (error) {
      return { success: false, error: `Failed to get locations: ${error.message}` };
    }
  }

  // Get full location hierarchy starting from cities
  async getFullLocationHierarchy() {
    try {
      const cities = await prisma.location.findMany({
        where: {
          type: 'CITY',
          parentId: null,
        },
        include: {
          children: {
            include: {
              children: {
                include: {
                  children: true,
                },
              },
            },
          },
        },
      });
      return { success: true, data: cities };
    } catch (error) {
      return { success: false, error: `Failed to get location hierarchy: ${error.message}` };
    }
  }

  // Get complete ancestry chain for a location
  async getLocationAncestry(id) {
    try {
      // Get the location
      const location = await prisma.location.findUnique({
        where: { id },
      });

      if (!location) {
        return { success: false, error: `Location with ID ${id} not found` };
      }

      // Build ancestry chain
      const ancestry = [location];
      let currentParentId = location.parentId;

      while (currentParentId) {
        const parent = await prisma.location.findUnique({
          where: { id: currentParentId },
        });

        if (!parent) break;

        ancestry.unshift(parent); // Add to beginning of array
        currentParentId = parent.parentId;
      }

      return { success: true, data: ancestry };
    } catch (error) {
      return { success: false, error: `Failed to get location ancestry: ${error.message}` };
    }
  }

  async getCityByName(name) {
    return await prisma.location.findFirst({
      where: { slug: name, type: 'CITY' },
    });
  }

  async getAreaByName(name) {
    return await prisma.location.findFirst({
      where: { slug: name, type: 'AREA' },
    });
  }

  async getLocationByName(name, type) {
    return await prisma.location.findFirst({
      where: { slug: name, type: type },
    });
  }
}

export { LocationRepository };
