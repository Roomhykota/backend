import { SuccessResponse } from '../utils/common/success-response.js';
import { ErrorResponse } from '../utils/common/error-response.js';
import { StatusCodes } from 'http-status-codes';
import TenantService from '../services/tenant-service.js';
import { Prisma } from '@prisma/client';
import { FileUpload } from '../middlewares/index.js';
import { createPicture } from './property-controller.js';
import prisma from '../utils/database/connect.js';

const tenantService = new TenantService();

// Set up multiple file upload middleware for profile image and documents
const multiUploader = FileUpload.upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'panCard', maxCount: 1 },
  { name: 'adharCard', maxCount: 1 }
]);

export async function createTenant(req, res) {
  try {
    const result = await tenantService.createTenant(req.body);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Tenant created successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function updateTenant(req, res) {
  multiUploader(req, res, async (err) => {
    if (err) {
      ErrorResponse.error = new Error("File upload failed");
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    try {
      const id = req.params.id;
      const updateData = { ...req.body };

      // Get current tenant to check for existing files
      const currentTenant = await prisma.user.findUnique({
        where: { id },
        include: {
          image: {
            select: {
              id: true,
              publicId: true,
              secureUrl: true,
            },
          },
          panCard: {
            select: {
              id: true,
              publicId: true,
              secureUrl: true,
            },
          },
          adharCard: {
            select: {
              id: true,
              publicId: true,
              secureUrl: true,
            },
          },
        },
      });

      if (!currentTenant) {
        ErrorResponse.success = false;
        ErrorResponse.message = 'Tenant not found';
        return res.status(StatusCodes.NOT_FOUND).json(ErrorResponse);
      }

      // Handle profile image upload
      if (req.files && req.files.image && req.files.image[0]) {
        try {
          const [uploadedImage] = await FileUpload.uploadFilesToCloudinary(
            req.files.image,
            `tenants/${currentTenant.email || id}/profile`
          );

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
          if (currentTenant.image?.publicId) {
            try {
              await FileUpload.deleteFileFromCloudinary(currentTenant.image.publicId);
              await prisma.picture.delete({
                where: { id: currentTenant.image.id }
              });
            } catch (deleteError) {
              console.error("Error deleting old profile image:", deleteError);
            }
          }
        } catch (imageError) {
          console.error("Error uploading profile image:", imageError);
          ErrorResponse.error = new Error("Failed to upload profile image");
          return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
        }
      }

      // Handle PAN card upload
      if (req.files && req.files.panCard && req.files.panCard[0]) {
        try {
          const [uploadedPanCard] = await FileUpload.uploadFilesToCloudinary(
            req.files.panCard,
            `tenants/${currentTenant.email || id}/documents`
          );

          const newPanCard = await createPicture({
            assetId: uploadedPanCard.asset_id,
            publicId: uploadedPanCard.public_id,
            secureUrl: uploadedPanCard.secure_url,
            format: uploadedPanCard.format,
            width: uploadedPanCard.width,
            height: uploadedPanCard.height,
            resourceType: uploadedPanCard.resource_type,
          });

          updateData.panCardId = newPanCard.id;

          // Delete old PAN card from Cloudinary if it exists
          if (currentTenant.panCard?.publicId) {
            try {
              await FileUpload.deleteFileFromCloudinary(currentTenant.panCard.publicId);
              await prisma.picture.delete({
                where: { id: currentTenant.panCard.id }
              });
            } catch (deleteError) {
              console.error("Error deleting old PAN card:", deleteError);
            }
          }
        } catch (panCardError) {
          console.error("Error uploading PAN card:", panCardError);
          ErrorResponse.error = new Error("Failed to upload PAN card");
          return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
        }
      }

      // Handle Aadhar card upload
      if (req.files && req.files.adharCard && req.files.adharCard[0]) {
        try {
          const [uploadedAdharCard] = await FileUpload.uploadFilesToCloudinary(
            req.files.adharCard,
            `tenants/${currentTenant.email || id}/documents`
          );

          const newAdharCard = await createPicture({
            assetId: uploadedAdharCard.asset_id,
            publicId: uploadedAdharCard.public_id,
            secureUrl: uploadedAdharCard.secure_url,
            format: uploadedAdharCard.format,
            width: uploadedAdharCard.width,
            height: uploadedAdharCard.height,
            resourceType: uploadedAdharCard.resource_type,
          });

          updateData.adharCardId = newAdharCard.id;

          // Delete old Aadhar card from Cloudinary if it exists
          if (currentTenant.adharCard?.publicId) {
            try {
              await FileUpload.deleteFileFromCloudinary(currentTenant.adharCard.publicId);
              await prisma.picture.delete({
                where: { id: currentTenant.adharCard.id }
              });
            } catch (deleteError) {
              console.error("Error deleting old Aadhar card:", deleteError);
            }
          }
        } catch (adharCardError) {
          console.error("Error uploading Aadhar card:", adharCardError);
          ErrorResponse.error = new Error("Failed to upload Aadhar card");
          return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
        }
      }

      // Update tenant in database
      const result = await tenantService.updateTenant(id, updateData);
      SuccessResponse.data = result;
      SuccessResponse.message = 'Tenant updated successfully';
      return res.status(StatusCodes.OK).json(SuccessResponse);
    } catch (error) {
      ErrorResponse.error = error;
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }
  });
}

export async function getAllTenants(req, res) {
  try {
    const { roleId, id: userId } = req.user;

    const filterQueries = {
      searchText: req.query.search || "",
      status: req.query?.status?.toUpperCase(),
    };

    const paginationQueries = {
      page: req.query.page,
      limit: req.query.limit,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    };

    const result = await tenantService.getAllTenants(filterQueries, paginationQueries, roleId, userId);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Registered tenants fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.log(error);
    if (error instanceof Prisma.PrismaClientValidationError) {
      ErrorResponse.success = false;
      delete ErrorResponse.data;
      ErrorResponse.message = 'Invalid filter or query parameters.';
      ErrorResponse.error = error.message
        .replace(/\n+/g, ' ') // Replace newlines with spaces
        .replace(/\s\s+/g, ' ') // Remove extra spaces
        .trim();
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    // Handle other types of errors
    ErrorResponse.success = false;
    ErrorResponse.message = 'Something went wrong while fetching registered tenants.';
    delete ErrorResponse.data;
    ErrorResponse.error = error.message
      .replace(/\n+/g, ' ') // Replace newlines with spaces
      .replace(/\s\s+/g, ' ') // Remove extra spaces
      .trim();
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

// New method for Tenant Records (RoomTenants)
export async function getAllTenantRecords(req, res) {
  try {
    const { roleId, id: userId } = req.user;

    const filterQueries = {
      searchText: req.query.searchText,
      status: req.query?.status?.toUpperCase(),
    };

    const paginationQueries = {
      page: req.query.page,
      limit: req.query.limit,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    };

    const result = await tenantService.getAllTenantRecords(filterQueries, paginationQueries, roleId, userId);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Tenant records fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.log(error);
    if (error instanceof Prisma.PrismaClientValidationError) {
      ErrorResponse.success = false;
      delete ErrorResponse.data;
      ErrorResponse.message = 'Invalid filter or query parameters.';
      ErrorResponse.error = error.message
        .replace(/\n+/g, ' ') // Replace newlines with spaces
        .replace(/\s\s+/g, ' ') // Remove extra spaces
        .trim();
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    // Handle other types of errors
    ErrorResponse.success = false;
    ErrorResponse.message = 'Something went wrong while fetching tenant records.';
    delete ErrorResponse.data;
    ErrorResponse.error = error.message
      .replace(/\n+/g, ' ') // Replace newlines with spaces
      .replace(/\s\s+/g, ' ') // Remove extra spaces
      .trim();
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getTenant(req, res) {
  try {
    const id = req.params.id;
    const result = await tenantService.getTenant(id);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Tenant fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

/**
 * Get a single tenant record by ID
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export async function getTenantRecord(req, res) {
  try {
    const id = req.params.id;
    const result = await tenantService.getTenantRecord(id);
    SuccessResponse.data = result;
    SuccessResponse.message = 'Tenant record fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.log(error);
    ErrorResponse.success = false;
    delete ErrorResponse.data;
    ErrorResponse.message = 'Something went wrong while fetching tenant record.';
    ErrorResponse.error = error.message
      .replace(/\n+/g, ' ') // Replace newlines with spaces
      .replace(/\s\s+/g, ' ') // Remove extra spaces
      .trim();
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function deleteTenant(req, res) {
  try {
    const id = req.params.id;
    const result = await tenantService.deleteTenant(id);
    SuccessResponse.message = 'Tenant deleted successfully';
    SuccessResponse.data = result;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
