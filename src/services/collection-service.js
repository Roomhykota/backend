import { CollectionRepository } from '../repository/collection-repository.js';

class CollectionService {
  constructor() {
    this.collectionRepository = new CollectionRepository();
  }

  /**
   * Create a new collection
   */
  async createCollection(data, creatorId) {
    try {
      // Validate required fields
      if (!data.title || !data.title.trim()) {
        throw new Error('Collection title is required');
      }

      if (data.title.length > 100) {
        throw new Error('Collection title must be less than 100 characters');
      }

      if (data.subtitle && data.subtitle.length > 200) {
        throw new Error('Collection subtitle must be less than 200 characters');
      }

      // Validate order if provided
      if (data.order !== undefined && (typeof data.order !== 'number' || data.order < 0)) {
        throw new Error('Order must be a non-negative number');
      }

      // Validate category if provided
      if (data.category !== undefined && !['GENERAL', 'CITY'].includes(data.category)) {
        throw new Error('Category must be either GENERAL or CITY');
      }

      // Validate properties if provided
      if (data.properties && !Array.isArray(data.properties)) {
        throw new Error('Properties must be an array');
      }

      const collectionData = {
        ...data,
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() || null,
        createdBy: creatorId,
      };

      const collection = await this.collectionRepository.createCollection(collectionData);
      return collection;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get collection by ID
   */
  async getCollectionById(id) {
    try {
      if (!id) {
        throw new Error('Collection ID is required');
      }

      const collection = await this.collectionRepository.getCollectionById(id);
      
      if (!collection) {
        throw new Error('Collection not found');
      }

      return collection;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all collections with filtering and pagination
   */
  async getAllCollections(filters = {}, pagination = {}) {
    try {
      // Validate pagination parameters
      const validatedPagination = {
        page: Math.max(1, parseInt(pagination.page) || 1),
        limit: Math.min(100, Math.max(1, parseInt(pagination.limit) || 10)),
        sortBy: pagination.sortBy || 'createdAt',
        sortOrder: ['asc', 'desc'].includes(pagination.sortOrder) ? pagination.sortOrder : 'desc',
      };

      // Validate filters
      const validatedFilters = {};
      if (filters.title) {
        validatedFilters.title = filters.title.trim();
      }
      if (filters.createdBy) {
        validatedFilters.createdBy = filters.createdBy;
      }
      if (filters.status) {
        validatedFilters.status = filters.status;
      }
      if (filters.showOnHome) {
        validatedFilters.showOnHome = filters.showOnHome;
      }
      if (filters.order !== undefined) {
        validatedFilters.order = parseInt(filters.order);
      }
      if (filters.category) {
        if (!['GENERAL', 'CITY'].includes(filters.category)) {
          throw new Error('Category must be either GENERAL or CITY');
        }
        validatedFilters.category = filters.category;
      }

      const result = await this.collectionRepository.getAllCollections(validatedFilters, validatedPagination);
      return result;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update collection
   */
  async updateCollection(id, data, creatorId) {
    try {
      if (!id) {
        throw new Error('Collection ID is required');
      }

      // Check if collection exists and user has permission
      const existingCollection = await this.collectionRepository.getCollectionById(id);
      if (!existingCollection) {
        throw new Error('Collection not found');
      }

      if (existingCollection.createdBy !== creatorId) {
        throw new Error('You do not have permission to update this collection');
      }

      // Validate fields
      if (data.title !== undefined) {
        if (!data.title || !data.title.trim()) {
          throw new Error('Collection title is required');
        }
        if (data.title.length > 100) {
          throw new Error('Collection title must be less than 100 characters');
        }
        data.title = data.title.trim();
      }

      if (data.subtitle !== undefined) {
        if (data.subtitle && data.subtitle.length > 200) {
          throw new Error('Collection subtitle must be less than 200 characters');
        }
        data.subtitle = data.subtitle?.trim() || null;
      }

      // Validate order if provided
      if (data.order !== undefined && (typeof data.order !== 'number' || data.order < 0)) {
        throw new Error('Order must be a non-negative number');
      }

      // Validate category if provided
      if (data.category !== undefined && !['GENERAL', 'CITY'].includes(data.category)) {
        throw new Error('Category must be either GENERAL or CITY');
      }

      // Validate properties if provided
      if (data.properties && !Array.isArray(data.properties)) {
        throw new Error('Properties must be an array');
      }

      const collection = await this.collectionRepository.updateCollection(id, data);
      return collection;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete collection
   */
  async deleteCollection(id, creatorId) {
    try {
      if (!id) {
        throw new Error('Collection ID is required');
      }

      // Check if collection exists and user has permission
      const existingCollection = await this.collectionRepository.getCollectionById(id);
      if (!existingCollection) {
        throw new Error('Collection not found');
      }

      if (existingCollection.createdBy !== creatorId) {
        throw new Error('You do not have permission to delete this collection');
      }

      const collection = await this.collectionRepository.deleteCollection(id);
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
      if (!creatorId) {
        throw new Error('Creator ID is required');
      }

      const validatedPagination = {
        page: Math.max(1, parseInt(pagination.page) || 1),
        limit: Math.min(100, Math.max(1, parseInt(pagination.limit) || 10)),
      };

      const result = await this.collectionRepository.getCollectionsByCreator(creatorId, validatedPagination);
      return result;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Add properties to collection
   */
  async addPropertiesToCollection(collectionId, propertyIds, creatorId) {
    try {
      if (!collectionId) {
        throw new Error('Collection ID is required');
      }

      if (!propertyIds || !Array.isArray(propertyIds) || propertyIds.length === 0) {
        throw new Error('Property IDs array is required');
      }

      // Check if collection exists and user has permission
      const existingCollection = await this.collectionRepository.getCollectionById(collectionId);
      if (!existingCollection) {
        throw new Error('Collection not found');
      }

      if (existingCollection.createdBy !== creatorId) {
        throw new Error('You do not have permission to modify this collection');
      }

      const collection = await this.collectionRepository.addPropertiesToCollection(collectionId, propertyIds);
      return collection;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Remove properties from collection
   */
  async removePropertiesFromCollection(collectionId, propertyIds, creatorId) {
    try {
      if (!collectionId) {
        throw new Error('Collection ID is required');
      }

      if (!propertyIds || !Array.isArray(propertyIds) || propertyIds.length === 0) {
        throw new Error('Property IDs array is required');
      }

      // Check if collection exists and user has permission
      const existingCollection = await this.collectionRepository.getCollectionById(collectionId);
      if (!existingCollection) {
        throw new Error('Collection not found');
      }

      if (existingCollection.createdBy !== creatorId) {
        throw new Error('You do not have permission to modify this collection');
      }

      const collection = await this.collectionRepository.removePropertiesFromCollection(collectionId, propertyIds);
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
      const stats = await this.collectionRepository.getCollectionStats(filters);
      return stats;
    } catch (error) {
      throw error;
    }
  }
}

export default CollectionService; 