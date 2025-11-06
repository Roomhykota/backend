import { LocationRepository } from "../repository/index.js";

class LocationService {
  constructor() {
    this.locationRepository = new LocationRepository();
  }

  async createLocation(data) {
    try {
      data.slug = data.name.trim().toLowerCase().replace(/ /g, "-");
      const location = await this.locationRepository.createLocation(data);
      return location;
    } catch (error) {
      throw error;
    }
  }

  async getLocationById(id) {
    try {
      const location = await this.locationRepository.getLocationById(id);
      return location;
    } catch (error) {
      throw error;
    }
  }

  async getLocationByName(name, type) {
    try {
      const location = await this.locationRepository.getLocationByName(name, type);
      return location;
    } catch (error) {
      throw error;
    }
  }
  async getLocations(data) {
    try {
      const search = data.search ? data.search : "";
      const type = data.type ? data.type : "";
      const sort = data.sort ? JSON.parse(data.sort) : {};
      const page = data.page ? parseInt(data.page) : 1;
      const limit = data.limit ? parseInt(data.limit) : 10;
      const skip = (page - 1) * limit;
      const locations = await this.locationRepository.getLocations(search, type, sort, skip, limit);
      return locations;
    } catch (error) {
      throw error;
    }
  }
  async getLocationsForWeb(data) {
    try {
      const q = data.q ? JSON.parse(data.q) : {};
      const type = data.type ? data.type : "";
      const sort = data.sort && JSON.parse(data.sort)
      const locations = await this.locationRepository.getLocationsForWeb(q, type, sort);
      return locations;
    } catch (error) {
      throw error;
    }
  }


  async getCitiesForWeb() {
    try {
      const locations = await this.locationRepository.getCitiesForWeb();
      return locations;
    } catch (error) {
      throw error;
    }
  }
  async updateLocation(data) {
    try {
      data.slug = data.name.trim().toLowerCase().replace(/ /g, "-");
      const updatedLocation = await this.locationRepository.updateLocation(data);
      return updatedLocation;
    } catch (error) {
      throw error;
    }
  }

  async deleteLocation(id) {
    try {
      await this.locationRepository.delete(id);
    } catch (error) {
      throw error;
    }
  }
}

export default LocationService;
