import { FileUpload } from "../middlewares/index.js";
import UserService from "../services/user-service.js";
import prisma from "../utils/database/connect.js";
import { generateUniqueCode } from "../utils/helpers/unique-code.js";
import { StatusCodes } from "http-status-codes";
import { clearCookies } from "../utils/tokens/setTokensCookies.js";
import { createPicture } from "./property-controller.js";
import PasswordResetService from '../services/password-reset-service.js';

const singleUploader = FileUpload.upload.single("image");

const userService = new UserService();
const passwordResetService = new PasswordResetService();

export const businessSignup = async (req, res) => {
  singleUploader(req, res, async (err) => {
    if (err) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "File upload error", details: err });
    }

    try {
      const response = await userService.businessSignup(
        {
          email: req.body.email,
          password: req.body.password,
          name: req.body.name,
          roles: req.body.role,
          business_name: req.body.business_name,
          image: req.file ? req.file.filename : "",
          business_category: req.body.business_category,
          contact_number: req.body.contact_number || "",
          opening_time: req.body.opening_time || "",
          closing_time: req.body.closing_time || "",
          lat: req.body.lat || "",
          long: req.body.long || "",
          address: req.body.address || "",
          description: req.body.description || "",
        },
        res
      );
      return res.status(201).json({
        success: true,
        message: "Successfully created a new user",
        data: response,
        err: {},
      });
    } catch (err) {
      return res.status(500).json({
        message: "Something went wrong",
        data: {},
        success: false,
        err: err,
      });
    }
  });
};

export const signup = async (req, res) => {
  try {
    const tenantRoleId = await prisma.role.findUnique({
      where: {
        name: "TENANT",
      },
    });

    const response = await userService.signup(
      {
        email: req.body.email,
        password: req.body.password,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        phone: req.body.phone,
        dateOfBirth: req.body.dateOfBirth,
        referralCode: generateUniqueCode(),
        roleId: tenantRoleId.id,
      },
      req.body.referralCode,
      res
    );
    
    console.log(`🎉 New tenant signed up: ${req.body.email}`);
    
    return res.status(201).json({
      success: true,
      message: "Successfully created a new user",
      data: response,
      err: {},
    });
  } catch (err) {
    console.error('❌ Signup error:', err);
    return res.status(500).json({
      message: "Something went wrong",
      data: {},
      success: false,
      err: err,
    });
  }
};

export const verifyEmail = async (req, res) => {
  try {
    // Extract request body parameters
    const { email, otp } = req.body;

    // Check if all required fields are provided
    if (!email || !otp) {
      return res.status(400).json({ status: "failed", message: "All fields are required" });
    }

    await userService.verifyEmail(email, otp);
    return res.status(200).json({ status: "success", message: "Email verified successfully" });
  } catch (error) {
    res.status(500).json({
      status: "failed",
      message: "Unable to verify email, please try again later",
    });
  }
};

export const login = async (req, res) => {
  try {
    const token = await userService.signin(req.body, res);
    return res.status(200).json({
      success: true,
      message: "Successfully logged in",
      data: token,
      err: {},
    });
  } catch (error) {
    return res.status(500).json({
      message: "Something went wrong",
      data: {},
      success: false,
      err: error,
    });
  }
};

export const tenantLogin = async (req, res) => {
  try {
    const token = await userService.tenantSignin(req.body, res);
    return res.status(200).json({
      success: true,
      message: "Successfully logged in",

      data: token,
      err: {},
    });
  } catch (error) {
    return res.status(500).json({
      message: "Something went wrong",
      data: {},
      success: false,
      err: error,
    });
  }
};

export const userProfile = async (req, res) => {
  try {
    const user = req.user;

    const result = await userService.userProfile(user);

    return res.status(200).json({
      success: true,
      message: "Successfully fetched the user profile",
      data: result,
      err: {},
    });
  } catch (error) {
    return res.status(500).json({
      message: "Something went wrong",
      data: {},
      success: false,
      err: error,
    });
  }
};

export const logout = async (req, res) => {
  try {
    // Optionally, you can blacklist the refresh token in the database
    const appType = req.headers["x-app-type"];
    const refreshToken = req.cookies[`${appType}_refresh_token`] || req.headers["x-refresh-token"];
    clearCookies(res, appType);

    if (refreshToken) {
      await prisma.userRefreshToken.deleteMany({
        where: { token: refreshToken },
      });
    }

    res.status(200).json({ status: "success", message: "Logout successful" });
  } catch (error) {
    res.status(500).json({
      status: "failed",
      message: "Unable to logout, please try again later",
    });
  }
};

export const changeUserPassword = async (req, res) => {
  try {
    const { password, password_confirmation } = req.body;

    // Check if both password and password_confirmation are provided
    if (!password || !password_confirmation) {
      return res.status(400).json({
        status: "failed",
        message: "New Password and Confirm New Password are required",
      });
    }

    // Check if password and password_confirmation match
    if (password !== password_confirmation) {
      return res.status(400).json({
        status: "failed",
        message: "New Password and Confirm New Password don't match",
      });
    }
    // above part will be in middleware ^

    // Update user's password
    await userService.changeUserPassword(req.user.id, password);

    // Send success response
    res.status(200).json({ status: "success", message: "Password changed successfully" });
  } catch (error) {
    res.status(500).json({
      status: "failed",
      message: "Unable to change password, please try again later",
    });
  }
};

export const sendUserPasswordResetEmail = async (req, res) => {
  try {
    const { email } = req.body;
    console.log('email',email)
    
    // Check if email is provided
    if (!email) {
      return res.status(400).json({ 
        status: "failed", 
        message: "Email field is required" 
      });
    }

    // Find user by email
    const user = await userService.getUserByEmail(email);
    
    if (!user) {
      // Don't reveal if email exists or not for security
      return res.status(200).json({
        status: "success",
        message: "If an account with that email exists, a password reset link has been sent.",
      });
    }

    // Create password reset token
    const passwordResetToken = await passwordResetService.createPasswordResetToken(user.id);
    
    // Send password reset email
    await passwordResetService.sendPasswordResetEmail(
      user.email, 
      user.firstName, 
      passwordResetToken.token
    );

    // Send success response
    res.status(200).json({
      status: "success",
      message: "If an account with that email exists, a password reset link has been sent.",
    });
  } catch (error) {
    console.error('Password reset email error:', error);
    res.status(500).json({
      status: "failed",
      message: "Unable to send password reset email. Please try again later.",
    });
  }
};

// Password Reset
export const userPasswordReset = async (req, res) => {
  try {
    const { password, password_confirmation } = req.body;
    const { token } = req.params;
    
    // Check if password and password_confirmation are provided
    if (!password || !password_confirmation) {
      return res.status(400).json({
        status: "failed",
        message: "New Password and Confirm New Password are required",
      });
    }

    // Check if password and password_confirmation match
    if (password !== password_confirmation) {
      return res.status(400).json({
        status: "failed",
        message: "New Password and Confirm New Password don't match",
      });
    }

    // Validate password strength (minimum 8 characters)
    if (password.length < 8) {
      return res.status(400).json({
        status: "failed",
        message: "Password must be at least 8 characters long",
      });
    }

    // Reset password using token
    const result = await passwordResetService.resetPassword(token, password);
    
    // Send success response
    res.status(200).json({ 
      status: "success", 
      message: "Password reset successfully" 
    });
  } catch (error) {
    console.error('Password reset error:', error);
    
    if (error.message === 'Invalid or expired token') {
      return res.status(400).json({
        status: "failed",
        message: "Invalid or expired reset link. Please request a new password reset.",
      });
    }
    
    if (error.message === 'Token has already been used') {
      return res.status(400).json({
        status: "failed",
        message: "This reset link has already been used. Please request a new password reset.",
      });
    }
    
    return res.status(500).json({
      status: "failed",
      message: "Unable to reset password. Please try again later.",
    });
  }
};



/**
 * Update user profile
 * PATCH: /auth/profile
 * req.body: { firstName?, lastName?, image?, password?, password_confirmation? }
 */
export const updateProfile = async (req, res) => {
  singleUploader(req, res, async (err) => {
    if (err) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ 
        success: false,
        message: "File upload error", 
        data: {}, 
        err: err 
      });
    }

    try {
      const userId = req.user.id;
      console.log('request-----',req.body)
      const { firstName, lastName, password, password_confirmation } = req.body;

      // Get current user data to handle image updates
      const currentUser = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          image: true
        }
      });

      if (!currentUser) {
        return res.status(StatusCodes.NOT_FOUND).json({
          success: false,
          message: "User not found",
          data: {},
          err: {}
        });
      }

      const updateData = {};

      // Handle name updates
      if (firstName !== undefined) {
        updateData.firstName = firstName;
      }
      if (lastName !== undefined) {
        updateData.lastName = lastName;
      }

      // Handle password update
      if (password) {
        updateData.password = userService.hashPassword(password);
      }

      // Handle image update
      if (req.file) {
        try {
          // Upload new image to Cloudinary
          const [uploadedImage] = await FileUpload.uploadFilesToCloudinary(
            [req.file], 
            `users/${currentUser.email}/profile`
          );

          // Create picture record
          const newImage = await createPicture({
            assetId: uploadedImage.asset_id,
            publicId: uploadedImage.public_id,
            secureUrl: uploadedImage.secure_url,
            format: uploadedImage.format,
            width: uploadedImage.width,
            height: uploadedImage.height,
            resourceType: uploadedImage.resource_type,
          });

          updateData.imageId = newImage.id;

          // Delete old image from Cloudinary if it exists
          if (currentUser.image?.publicId) {
            try {
              await FileUpload.deleteFileFromCloudinary(currentUser.image.publicId);
              // Delete old picture record from database
              await prisma.picture.delete({
                where: { id: currentUser.image.id }
              });
            } catch (deleteError) {
              console.error("Error deleting old image:", deleteError);
            }
          }
        } catch (imageError) {
          console.error("Error uploading image:", imageError);
          return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Failed to upload image",
            data: {},
            err: imageError
          });
        }
      }

      // Update user in database
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: updateData,
        include: {
          image: {
            select: {
              secureUrl: true,
            },
          },
          role: {
            select: {
              name: true,
              permissions: true,
            },
          },
        },
      });

      // Remove password from response
      delete updatedUser.password;

      return res.status(StatusCodes.OK).json({
        success: true,
        message: "Profile updated successfully",
        data: updatedUser,
        err: {}
      });

    } catch (error) {
      console.error("Profile update error:", error);
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to update profile",
        data: {},
        err: error
      });
    }
  });
};
