import prisma from "../utils/database/connect.js";
import CrudRepository from "./crud-repository.js";

class EmailVerificationRepository extends CrudRepository {
  constructor() {
    super(prisma.emailVerification);
  }

  async findBy(data) {
    try {
      const response = await prisma.emailVerification.findFirst({
        where: data,
      });
      return response;
    } catch (error) {
      throw error;
    }
  }
}

export { EmailVerificationRepository };
