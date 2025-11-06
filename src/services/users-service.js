import { UserRepository } from "../repository/index.js";
import { StatusCodes } from "http-status-codes";
import AppError from "../utils/errors/app-error.js";
class UserService {
  constructor() {
    this.userRepository = new UserRepository();
  }

  async create(data) {
    try {
      const user = await this.userRepository.create(data);
      return user;
    } catch (error) {
      throw error;
    }
  }

  async get(id) {
    const user = await this.userRepository.get(id, [
      "favourite_coupons",
      "bank_accounts",
    ]);
    return user;
  }

  async update(id, data) {
    try {
      const user = await this.userRepository.update(id, data);

      return user;
    } catch (error) {
      throw new AppError(
        "Cannot update the user ",
        StatusCodes.INTERNAL_SERVER_ERROR
      );
    }
  }

  async delete(id) {
    try {
      const user = await this.userRepository.destroy(id);
      return user;
    } catch (error) {
      if (error.statusCode === StatusCodes.NOT_FOUND) {
        throw new AppError(
          "The user you requested to delete is not present",
          error.statusCode
        );
      }
      throw new AppError(
        "Cannot delete the user ",
        StatusCodes.INTERNAL_SERVER_ERROR
      );
    }
  }

  async updateFavCoupons(userId, couponId) {
    try {
      const user = await this.get(userId);
      if (!user) {
        throw new AppError("User not found", StatusCodes.NOT_FOUND);
      }

      // Check if the coupon exists in the array
      const couponExists = user.favourite_coupons.some(
        (coupon) => coupon._id.toString() === couponId
      );

      if (couponExists) {
        // Remove all matching coupons
        user.favourite_coupons = user.favourite_coupons.filter(
          (coupon) => coupon._id.toString() !== couponId
        );
      } else {
        // Add the coupon if it doesn't exist
        user.favourite_coupons.push(couponId);
      }

      const updatedUser = await user.save();
      return updatedUser;
    } catch (error) {
      console.error("Error updating favorite coupons:", error);
      throw new AppError(
        "Failed to update favorite coupons",
        StatusCodes.INTERNAL_SERVER_ERROR
      );
    }
  }
}

export default UserService;
