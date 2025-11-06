import { PictureCategory, Prisma } from "@prisma/client";
import { FileUpload } from "../middlewares/index.js";
import { createPicture } from "./property-controller.js";
import { SuccessResponse } from "../utils/common/success-response.js";
import { ErrorResponse } from "../utils/common/error-response.js";
import { StatusCodes } from "http-status-codes";
import AdminTeamService from "../services/admin-team-service.js";
import bcrypt from "bcrypt";
import { ServerConfig } from "../config/index.js";
// import { generateUserId } from "./client-controller.js";

const multiUploader = FileUpload.upload.any();

const teamService = new AdminTeamService();

function hashPassword(password) {
  const salt = bcrypt.genSaltSync(+ServerConfig.SALT);


  const hashedPassword = bcrypt.hashSync(password, salt);

  return hashedPassword;
}

export async function createUser(req, res) {
  try {
    await new Promise((resolve, reject) => {
      multiUploader(req, res, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    const userData = JSON.parse(req.body.data);

    userData.password = hashPassword(userData.password ?? "roomhy@123");

    const uniqueKey = `${userData.firstName} ${userData.lastName} ${userData.phone}`;

    const filesGroupedByFieldname = req.files.reduce((acc, file) => {
      if (!acc[file.fieldname]) {
        acc[file.fieldname] = [];
      }
      acc[file.fieldname].push(file);
      return acc;
    }, {});

    // 1. Handle Property Thumbnail
    // let propertyThumbnailId = null;
    if (filesGroupedByFieldname.adhar) {
      const [uploadedAdhar] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.adhar, `users/${uniqueKey}/documents`);
      userData.adharCard = await createPicture({
        assetId: uploadedAdhar.asset_id,
        publicId: uploadedAdhar.public_id,
        secureUrl: uploadedAdhar.secure_url,
        format: uploadedAdhar.format,
        width: uploadedAdhar.width,
        height: uploadedAdhar.height,
        resourceType: uploadedAdhar.resource_type,
        category: PictureCategory.ADHAR_CARD,
      });
    }
    if (filesGroupedByFieldname.taxReceipt) {
      const [uploadedTaxReceipt] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.taxReceipt, `users/${uniqueKey}/documents`);
      userData.taxReceipt = await createPicture({
        assetId: uploadedTaxReceipt.asset_id,
        publicId: uploadedTaxReceipt.public_id,
        secureUrl: uploadedTaxReceipt.secure_url,
        format: uploadedTaxReceipt.format,
        width: uploadedTaxReceipt.width,
        height: uploadedTaxReceipt.height,
        resourceType: uploadedTaxReceipt.resource_type,
        category: PictureCategory.TAX_RECEIPT,
      });
      // userData.taxReceiptId = taxReceiptImage.id;
    }
    if (filesGroupedByFieldname.utilityBill) {
      const [uploadedUtilityBill] = await FileUpload.uploadFilesToCloudinary(filesGroupedByFieldname.utilityBill, `users/${uniqueKey}/documents`);
      userData.utilityBill = await createPicture({
        assetId: uploadedUtilityBill.asset_id,
        publicId: uploadedUtilityBill.public_id,
        secureUrl: uploadedUtilityBill.secure_url,
        format: uploadedUtilityBill.format,
        width: uploadedUtilityBill.width,
        height: uploadedUtilityBill.height,
        resourceType: uploadedUtilityBill.resource_type,
        category: PictureCategory.UTILITY_BILL,
      });
      // userData.utilityBillId = utilityBillImage.id;
    }

    const team = await teamService.createUser(userData);
    SuccessResponse.data = team;
    SuccessResponse.message = "User created successfully";
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getAllUsers(req, res) {
  try {
    const filterQueries = {
      searchText: req.query.searchText,
      phone: req.query?.phone,
    };

    const paginationQueries = {
      page: req.query.page,
      limit: req.query.limit,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    };

    const result = await teamService.getAllUsers(filterQueries, paginationQueries);
    SuccessResponse.data = result;
    SuccessResponse.message = "Users fetched successfully";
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

export async function getUser(req, res) {
  try {
    const id = req.params.id;
    const team = await teamService.getUser(id);
    SuccessResponse.data = team;
    SuccessResponse.message = "User fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function deleteUser(req, res) {
  try {
    const id = req.params.id;
    const team = await teamService.deleteUser(id);
    SuccessResponse.message = "User deleted successfully";
    SuccessResponse.data = team;
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
