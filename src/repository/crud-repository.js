class CrudRepository {
  constructor(model) {
    this.model = model;
  }

  async create(data) {
    try {
      const result = await this.model.create({
        data: data,
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async destroy(id) {
    try {
      const result = await this.model.findByIdAndDelete(id);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async get(id) {
    try {
      const result = await this.model.findUnique({
        where: { id },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getAll() {
    try {
      const result = await this.model.findMany({});
      return result;
    } catch (error) {
      throw error;
    }
  }

  async update(data) {
    try {
      const result = await this.model.findByIdAndUpdate(id, data, {
        new: true,
      });
      return result;
    } catch (error) {
      throw error;
    }
  }
}

export default CrudRepository;
