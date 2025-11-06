import { FileUpload } from "../middlewares/index.js";
import { createPicture } from "./property-controller.js";
import LocationService from "../services/location-service.js";
import { SuccessResponse, ErrorResponse } from "../utils/common/index.js";
import { StatusCodes } from "http-status-codes";
import { CloudinaryConfig } from "../config/index.js";

const locationService = new LocationService();

// Set up multiple file upload middleware for both images
const multiUploader = FileUpload.upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'image2', maxCount: 1 }
]);

export async function createLocation(req, res) {
  multiUploader(req, res, async function (err) {
    if (err) {
      throw new Error("Image upload failed");
    }

    try {
      const locationData = {
        ...req.body,
        showInHome: req.body.showInHome === "true" ? true : false,
      };

      // Handle first image upload (image)
      if (req.files && req.files.image && req.files.image[0]) {
        const [uploadedImage] = await FileUpload.uploadFilesToCloudinary(
          req.files.image,
          `locations/${locationData.name}/image1`
        );

        const image = await createPicture({
          assetId: uploadedImage.asset_id,
          publicId: uploadedImage.public_id,
          secureUrl: uploadedImage.secure_url,
          format: uploadedImage.format,
          width: uploadedImage.width,
          height: uploadedImage.height,
          resourceType: uploadedImage.resource_type,
        });
        locationData.imageId = image.id;
      }

      // Handle second image upload (image2)
      if (req.files && req.files.image2 && req.files.image2[0]) {
        const [uploadedImage2] = await FileUpload.uploadFilesToCloudinary(
          req.files.image2,
          `locations/${locationData.name}/image2`
        );

        const image2 = await createPicture({
          assetId: uploadedImage2.asset_id,
          publicId: uploadedImage2.public_id,
          secureUrl: uploadedImage2.secure_url,
          format: uploadedImage2.format,
          width: uploadedImage2.width,
          height: uploadedImage2.height,
          resourceType: uploadedImage2.resource_type,
        });
        locationData.image2Id = image2.id;
      }

      const location = await locationService.createLocation(locationData);
      SuccessResponse.data = location;
      SuccessResponse.message = "Location created successfully";
      return res.status(StatusCodes.CREATED).json(SuccessResponse);
    } catch (error) {
      // Cleanup uploaded images from cloudinary in case of error
      if (req.files) {
        try {
          if (req.files.image && req.files.image[0]) {
            const uploadedImage = await FileUpload.uploadFilesToCloudinary(
              req.files.image,
              `locations/${locationData.name}/image1`
            );
            await CloudinaryConfig.destroy(uploadedImage[0].public_id);
          }
          if (req.files.image2 && req.files.image2[0]) {
            const uploadedImage2 = await FileUpload.uploadFilesToCloudinary(
              req.files.image2,
              `locations/${locationData.name}/image2`
            );
            await CloudinaryConfig.destroy(uploadedImage2[0].public_id);
          }
        } catch (cleanupError) {
          console.error('Error cleaning up images:', cleanupError);
        }
      }
      
      ErrorResponse.error = error;
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }
  });
}

export async function getLocations(req, res) {
  try {
    const locations = await locationService.getLocations(req.query);
    SuccessResponse.data = locations;
    SuccessResponse.message = "Locations fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.log(error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
  }
}
export async function getLocationsForWeb(req, res) {
  try {
    const locations = await locationService.getLocationsForWeb(req.query);
    SuccessResponse.data = locations;
    SuccessResponse.message = "Locations fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
  }
}

export async function getCitiesForWeb(req, res) {
  try {
    const locations = await locationService.getCitiesForWeb();
    SuccessResponse.data = locations;
    SuccessResponse.message = "Cities fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    
    ErrorResponse.error = error;
    ErrorResponse.message = error.message;
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
  }
}

export async function updateLocation(req, res) {
  multiUploader(req, res, async function (err) {
    if (err) {
      throw new Error("Image upload failed");
    }

    try {
      const locationData = {
        ...req.body,
        showInHome: req.body.showInHome === "true" ? true : false,
      };

      // Handle first image upload (image)
      if (req.files && req.files.image && req.files.image[0]) {
        const [uploadedImage] = await FileUpload.uploadFilesToCloudinary(
          req.files.image,
          `locations/${locationData.name}/image1`
        );

        const image = await createPicture({
          assetId: uploadedImage.asset_id,
          publicId: uploadedImage.public_id,
          secureUrl: uploadedImage.secure_url,
          format: uploadedImage.format,
          width: uploadedImage.width,
          height: uploadedImage.height,
          resourceType: uploadedImage.resource_type,
        });
        locationData.imageId = image.id;
      }

      // Handle second image upload (image2)
      if (req.files && req.files.image2 && req.files.image2[0]) {
        const [uploadedImage2] = await FileUpload.uploadFilesToCloudinary(
          req.files.image2,
          `locations/${locationData.name}/image2`
        );

        const image2 = await createPicture({
          assetId: uploadedImage2.asset_id,
          publicId: uploadedImage2.public_id,
          secureUrl: uploadedImage2.secure_url,
          format: uploadedImage2.format,
          width: uploadedImage2.width,
          height: uploadedImage2.height,
          resourceType: uploadedImage2.resource_type,
        });
        locationData.image2Id = image2.id;
      }

      const updatedLocation = await locationService.updateLocation(locationData);
      SuccessResponse.data = updatedLocation;
      SuccessResponse.message = "Location updated successfully";
      return res.status(StatusCodes.OK).json(SuccessResponse);
    } catch (error) {
      // Cleanup uploaded images from cloudinary in case of error
      if (req.files) {
        try {
          if (req.files.image && req.files.image[0]) {
            const uploadedImage = await FileUpload.uploadFilesToCloudinary(
              req.files.image,
              `locations/${locationData.name}/image1`
            );
            await CloudinaryConfig.destroy(uploadedImage[0].public_id);
          }
          if (req.files.image2 && req.files.image2[0]) {
            const uploadedImage2 = await FileUpload.uploadFilesToCloudinary(
              req.files.image2,
              `locations/${locationData.name}/image2`
            );
            await CloudinaryConfig.destroy(uploadedImage2[0].public_id);
          }
        } catch (cleanupError) {
          console.error('Error cleaning up images:', cleanupError);
        }
      }
      
      ErrorResponse.error = error;
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }
  });
}
