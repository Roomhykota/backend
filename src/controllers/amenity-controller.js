import { FileUpload } from "../middlewares/index.js";
import AmenityService from "../services/amenity-service.js";
import { SuccessResponse, ErrorResponse } from "../utils/common/index.js";
import { StatusCodes } from "http-status-codes";
const multiUploader = FileUpload.upload.fields([
  {
    name: "image",
    maxCount: 1,
  },
]);
const amenityService = new AmenityService();

export async function createAmenity(req, res) {
  multiUploader(req, res, async function (err) {
    if (err) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err });
    }

    try {
      const amenityData = {
        ...req.body,
      };
      // if (req.files.image) {
      //   amenityData.image = req.files.image[0].filename;
      // }

      const amenity = await amenityService.createAmenity(amenityData);
      SuccessResponse.data = amenity;
      SuccessResponse.message = "Amenity created successfully";
      return res.status(StatusCodes.CREATED).json(SuccessResponse);
    } catch (error) {
      
      ErrorResponse.error = error;
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }
  });
}
export async function getAmenities(req, res) {
  try {
    // const {} = req.query;
    const amenities = await amenityService.getAllAmenities(req.query);
    SuccessResponse.data = amenities;
    SuccessResponse.message = "Amenities fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
  }
}
