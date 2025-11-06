import { FileUpload } from "../middlewares/index.js";
import ServiceService from "../services/service-service.js";
import { SuccessResponse, ErrorResponse } from "../utils/common/index.js";
import { StatusCodes } from "http-status-codes";
const multiUploader = FileUpload.upload.fields([
  {
    name: "image",
    maxCount: 1,
  },
]);
const serviceService = new ServiceService();

export async function createService(req, res) {
  multiUploader(req, res, async function (err) {
    if (err) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err });
    }

    try {
      const serviceData = {
        ...req.body,
      };
      if (req.files.image) {
        serviceData.image = req.files.image[0].filename;
      }
      if (req.files.pictures) {
        serviceData.pictures = req.files.pictures.map((picture) => picture.filename);
      }

      const service = await serviceService.createService(serviceData);
      SuccessResponse.data = service;
      SuccessResponse.message = "Service created successfully";
      return res.status(StatusCodes.CREATED).json(SuccessResponse);
    } catch (error) {
      
      ErrorResponse.error = error;
      return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }
  });
}
export async function getServices(req, res) {
  try {
    // const {} = req.query;
    const services = await serviceService.getAllServices(req.query);
    SuccessResponse.data = services;
    SuccessResponse.message = "Services fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
  }
}
