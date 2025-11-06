import { Prisma } from "@prisma/client";
import { FileUpload } from "../middlewares/index.js";
import { createPicture, cleanupUploadedFiles, cleanupCloudinaryImages } from "./property-controller.js";
import { SuccessResponse } from "../utils/common/success-response.js";
import { ErrorResponse } from "../utils/common/error-response.js";
import { StatusCodes } from "http-status-codes";
import PropertyOwnerService from "../services/property-owner-service.js";
import prisma from "../utils/database/connect.js";
import { hashPassword } from "../repository/user-repository.js";

const multiUploader = FileUpload.upload.any();
const propertyOwnerService = new PropertyOwnerService();

export const generateUserId = async () => {
  const lastClient = await propertyOwnerService.getLastClient();
  return lastClient;
};

export async function updatePropertyOwner(req, res) {
  try {
    await new Promise((resolve, reject) => {
      multiUploader(req, res, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    const id = req.params.id;

    const isUserExist = await prisma.user.findFirst({
      where: {
        id: id,
      },
      include: {
        image: true, // Profile image
        panCard: true, // Pan card image
        adharCard: true, // Adhar card image
      },
    });

    if (!isUserExist) {
      throw new Error("User not found");
    }

    const propertyOwnerData = JSON.parse(req.body.data);

    const filesGroupedByFieldname = req.files.reduce((acc, file) => {
      if (!acc[file.fieldname]) {
        acc[file.fieldname] = [];
      }
      acc[file.fieldname].push(file);
      return acc;
    }, {});

    // Handle Profile Image
    if (filesGroupedByFieldname.profileImg) {
      // Delete old profile image from Cloudinary if it exists
      if (isUserExist.image?.publicId) {
        await FileUpload.deleteFileFromCloudinary(isUserExist.image.publicId);
      }

      const [uploadedProfileImg] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.profileImg, `owners/${isUserExist.email}/profile`);
      propertyOwnerData.profileImg = await createPicture({
        assetId: uploadedProfileImg.asset_id,
        publicId: uploadedProfileImg.public_id,
        secureUrl: uploadedProfileImg.secure_url,
        format: uploadedProfileImg.format,
        width: uploadedProfileImg.width,
        height: uploadedProfileImg.height,
        resourceType: uploadedProfileImg.resource_type,
      });
    } else {
      propertyOwnerData.profileImg = isUserExist.image;
    }

    // Handle Pan Card
    if (filesGroupedByFieldname?.panCard) {
      // Delete old pan card from Cloudinary if it exists
      if (isUserExist.panCard?.publicId) {
        await FileUpload.deleteFileFromCloudinary(isUserExist.panCard.publicId);
      }

      const [uploadedPanCard] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.panCard, `owners/${isUserExist.email}/documents`);
      propertyOwnerData.panCard = await createPicture({
        assetId: uploadedPanCard.asset_id,
        publicId: uploadedPanCard.public_id,
        secureUrl: uploadedPanCard.secure_url,
        format: uploadedPanCard.format,
        width: uploadedPanCard.width,
        height: uploadedPanCard.height,
        resourceType: uploadedPanCard.resource_type,
      });
    } else {
      propertyOwnerData.panCard = isUserExist.panCard;
    }

    // Handle Adhar Card
    if (filesGroupedByFieldname.adhar) {
      // Delete old adhar card from Cloudinary if it exists
      if (isUserExist.adharCard?.publicId) {
        await FileUpload.deleteFileFromCloudinary(isUserExist.adharCard.publicId);
      }

      const [uploadedAdhar] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.adhar, `owners/${isUserExist.email}/documents`);
      propertyOwnerData.adharCard = await createPicture({
        assetId: uploadedAdhar.asset_id,
        publicId: uploadedAdhar.public_id,
        secureUrl: uploadedAdhar.secure_url,
        format: uploadedAdhar.format,
        width: uploadedAdhar.width,
        height: uploadedAdhar.height,
        resourceType: uploadedAdhar.resource_type,
      });
    } else {
      propertyOwnerData.adharCard = isUserExist.adharCard;
    }

    propertyOwnerData.password = hashPassword(propertyOwnerData.password);

    const result = await propertyOwnerService.updatePropertyOwner(id, propertyOwnerData);
    SuccessResponse.data = result;
    SuccessResponse.message = "Property owner updated successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    

    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getAllOwners(req, res) {
  try {
    const filterQueries = req.query.q ? JSON.parse(req.query.q) : {};

    const paginationQueries = {
      page: req.query.page,
      limit: req.query.limit,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    };
    const { id: userId, roleId } = req.user;
    const result = await propertyOwnerService.getAllOwners(filterQueries, paginationQueries, userId, roleId);
    SuccessResponse.data = result;
    SuccessResponse.message = "Owners fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientValidationError) {
      ErrorResponse.success = false;
      delete ErrorResponse.data;
      ErrorResponse.message = "Invalid filter or query parameters.";
      ErrorResponse.error = error.message
        .replace(/\n+/g, " ") // Replace newlines with spaces
        .replace(/\s\s+/g, " ") // Remove extra spaces
        .trim();
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    // Handle other types of errors
    ErrorResponse.success = false;
    ErrorResponse.message = "Something went wrong while fetching properties.";
    delete ErrorResponse.data;
    ErrorResponse.error = error.message
      .replace(/\n+/g, " ") // Replace newlines with spaces
      .replace(/\s\s+/g, " ") // Remove extra spaces
      .trim();
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getOwner(req, res) {
  try {
    const id = req.params.id;
    const client = await propertyOwnerService.getOwner(id);
    SuccessResponse.data = client;
    SuccessResponse.message = "Client fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function deletePropertyOwner(req, res) {
  try {
    const id = req.params.id;
    const client = await propertyOwnerService.deletePropertyOwner(id);
    SuccessResponse.message = "Property Owners deleted successfully";
    SuccessResponse.data = client;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Comprehensive Property Owner Update API (v2)
 * Handles owner information updates including personal info, bank details, and documents
 */
export async function updatePropertyOwnerComprehensive(req, res) {
  // Store uploaded images for cleanup in case of failure
  const uploadedPictures = [];

  try {
    // Parse FormData
    await new Promise((resolve, reject) => {
      multiUploader(req, res, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    const ownerId = req.params.id;
    const data = JSON.parse(req.body.data);
    const files = req.files || [];

    // Validate owner exists
    const existingOwner = await prisma.user.findUnique({
      where: { id: ownerId },
      include: {
        image: true,
        adharCard: true,
        panCard: true,
        city: true,
        area: true,
      },
    });

    if (!existingOwner) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Property owner not found',
        error: 'No owner found with the provided ID',
      });
    }

    // Group files by fieldname
    const filesGroupedByFieldname = files.reduce((acc, file) => {
      if (!acc[file.fieldname]) {
        acc[file.fieldname] = [];
      }
      acc[file.fieldname].push(file);
      return acc;
    }, {});

    // Extract owner data and image changes
    const { imageChanges, ...ownerData } = data;

    // Process profile image if uploaded or if image changes are indicated
    if (filesGroupedByFieldname.profileImg && filesGroupedByFieldname.profileImg.length > 0) {
      // Delete old profile image if exists
      if (existingOwner.image?.publicId) {
        await FileUpload.deleteFileFromCloudinary(existingOwner.image.publicId);
      }

      const [uploadedProfileImg] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.profileImg, `owners/${existingOwner.email}/profile`);
      const profilePicture = await createPicture({
        assetId: uploadedProfileImg.asset_id,
        publicId: uploadedProfileImg.public_id,
        secureUrl: uploadedProfileImg.secure_url,
        format: uploadedProfileImg.format,
        width: uploadedProfileImg.width,
        height: uploadedProfileImg.height,
        resourceType: uploadedProfileImg.resource_type,
      });
      uploadedPictures.push(profilePicture);
      ownerData.profileImgId = profilePicture.id;
    } else if (imageChanges?.profileImg === null || imageChanges?.profileImg === 'remove') {
      // Handle case where profile image should be removed
      if (existingOwner.image?.publicId) {
        await FileUpload.deleteFileFromCloudinary(existingOwner.image.publicId);
        await prisma.picture.delete({
          where: { id: existingOwner.image.id }
        });
      }
      ownerData.profileImgId = null;
    }

    // Process adhar card if uploaded or if image changes are indicated
    if (filesGroupedByFieldname.adhar && filesGroupedByFieldname.adhar.length > 0) {
      // Delete old adhar card if exists
      if (existingOwner.adharCard?.publicId) {
        await FileUpload.deleteFileFromCloudinary(existingOwner.adharCard.publicId);
      }

      const [uploadedAdhar] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.adhar, `owners/${existingOwner.email}/documents`);
      const adharPicture = await createPicture({
        assetId: uploadedAdhar.asset_id,
        publicId: uploadedAdhar.public_id,
        secureUrl: uploadedAdhar.secure_url,
        format: uploadedAdhar.format,
        width: uploadedAdhar.width,
        height: uploadedAdhar.height,
        resourceType: uploadedAdhar.resource_type,
      });
      uploadedPictures.push(adharPicture);
      ownerData.adharCardId = adharPicture.id;
    } else if (imageChanges?.adharCard === null || imageChanges?.adharCard === 'remove') {
      // Handle case where adhar card should be removed
      if (existingOwner.adharCard?.publicId) {
        await FileUpload.deleteFileFromCloudinary(existingOwner.adharCard.publicId);
        await prisma.picture.delete({
          where: { id: existingOwner.adharCard.id }
        });
      }
      ownerData.adharCardId = null;
    }

    // Process pan card if uploaded or if image changes are indicated
    if (filesGroupedByFieldname.panCard && filesGroupedByFieldname.panCard.length > 0) {
      // Delete old pan card if exists
      if (existingOwner.panCard?.publicId) {
        await FileUpload.deleteFileFromCloudinary(existingOwner.panCard.publicId);
      }

      const [uploadedPanCard] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.panCard, `owners/${existingOwner.email}/documents`);
      const panCardPicture = await createPicture({
        assetId: uploadedPanCard.asset_id,
        publicId: uploadedPanCard.public_id,
        secureUrl: uploadedPanCard.secure_url,
        format: uploadedPanCard.format,
        width: uploadedPanCard.width,
        height: uploadedPanCard.height,
        resourceType: uploadedPanCard.resource_type,
      });
      uploadedPictures.push(panCardPicture);
      ownerData.panCardId = panCardPicture.id;
    } else if (imageChanges?.panCard === null || imageChanges?.panCard === 'remove') {
      // Handle case where pan card should be removed
      if (existingOwner.panCard?.publicId) {
        await FileUpload.deleteFileFromCloudinary(existingOwner.panCard.publicId);
        await prisma.picture.delete({
          where: { id: existingOwner.panCard.id }
        });
      }
      ownerData.panCardId = null;
    }

    // Hash password if provided
    if (ownerData.password) {
      ownerData.password = hashPassword(ownerData.password);
    }

    // Prepare update data
    const updateData = {
      firstName: ownerData.firstName,
      lastName: ownerData.lastName,
      phone: ownerData.phone,
      address: ownerData.address,
      zipCode: ownerData.zipCode,
      ifsc: ownerData.ifsc,
      accountNo: ownerData.accountNo,
      bankName: ownerData.bankName,
      branchName: ownerData.branchName,
      region: ownerData.region,
    };

    // Add password if provided
    if (ownerData.password) {
      updateData.password = ownerData.password;
    }

    // Add city connection if provided
    if (ownerData.city) {
      updateData.city = { connect: { id: ownerData.city } };
    }

    // Add area connection if provided
    if (ownerData.area) {
      updateData.area = { connect: { id: ownerData.area } };
    }

    // Add image connections if new images were uploaded or removed
    if (ownerData.profileImgId !== undefined) {
      if (ownerData.profileImgId === null) {
        updateData.image = { disconnect: true };
      } else {
        updateData.image = { connect: { id: ownerData.profileImgId } };
      }
    }

    if (ownerData.adharCardId !== undefined) {
      if (ownerData.adharCardId === null) {
        updateData.adharCard = { disconnect: true };
      } else {
        updateData.adharCard = { connect: { id: ownerData.adharCardId } };
      }
    }

    if (ownerData.panCardId !== undefined) {
      if (ownerData.panCardId === null) {
        updateData.panCard = { disconnect: true };
      } else {
        updateData.panCard = { connect: { id: ownerData.panCardId } };
      }
    }

    // Update owner in database
    const updatedOwner = await prisma.user.update({
      where: { id: ownerId },
      data: updateData,
      include: {
        image: true,
        adharCard: true,
        panCard: true,
        city: true,
        area: true,
      },
    });

    // Clean up local uploaded files after successful transaction
    await cleanupUploadedFiles(files);

    SuccessResponse.data = { owner: updatedOwner };
    SuccessResponse.message = 'Property owner updated successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);

  } catch (error) {
    console.error('Error in updatePropertyOwnerComprehensive:', error);

    // Cleanup all uploaded images from both Cloudinary and database
    await cleanupCloudinaryImages(uploadedPictures);

    // Cleanup local uploaded files
    await cleanupUploadedFiles(req.files);

    // Handle specific error types
    if (error.name === 'PrismaClientKnownRequestError') {
      if (error.code === 'P2025') {
        return res.status(StatusCodes.NOT_FOUND).json({
          success: false,
          message: 'Property owner not found',
          error: 'No owner found with the provided ID',
        });
      }
    }

    ErrorResponse.success = false;
    ErrorResponse.message = 'Failed to update property owner';
    ErrorResponse.error = error.message;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
