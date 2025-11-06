import EnquiryService from "../services/enquiry-service.js";
import { SuccessResponse, ErrorResponse } from "../utils/common/index.js";
import { StatusCodes } from "http-status-codes";

const enquiryService = new EnquiryService();

export async function createEnquiry(req, res) {
  try {
    const enquiry = await enquiryService.createEnquiry(req.body);
    console.log('asdasdasd--',req.body);
    SuccessResponse.data = enquiry;
    SuccessResponse.message = "Enquiry created successfully";
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getEnquiries(req, res) {
  try {
    // const {} = req.query;
    const enquiries = await enquiryService.getAllEnquiries(req.query);
    SuccessResponse.data = enquiries;
    SuccessResponse.message = "Enquiries fetched successfully";
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.log('error---', error);
    ErrorResponse.error = error;
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
  }
}
