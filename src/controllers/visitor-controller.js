import VisitorService from '../services/visitor-service.js';
import { SuccessResponse, ErrorResponse } from '../utils/common/index.js';
import { StatusCodes } from 'http-status-codes';
import prisma from '../utils/database/connect.js';

const visitorService = new VisitorService();

export async function createVisitor(req, res) {
  try {
    const { ownerId, tenantId, propertyId, date, time, visitorName, visitorContact, getUpdateOnWhatsapp, termsAccepted } = req.body;
    // Validate required fields
    if (!ownerId || !tenantId || !date || !time || !propertyId || !visitorName) {
      throw new Error('ownerId, tenantId, date, time,visitorName and propertyId are required');
    }

    // Check if property exists
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });
    if (!property) {
      throw new Error('Property not found');
    }

    // Check if owner exists
    const owner = await prisma.user.findUnique({
      where: { id: ownerId },
    });
    if (!owner) {
      throw new Error('Owner not found');
    }

    // Check if tenant exists
    const tenant = await prisma.user.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) {
      throw new Error('Tenant not found');
    }

    const updatedBody = {
      ownerId,
      tenantId,
      date: new Date(date),
      propertyId,
      time,
      visitorName,
      visitorContact,
      getUpdateOnWhatsapp,
      termsAccepted,
    };

    const visitor = await visitorService.createVisitor(updatedBody);
    SuccessResponse.data = visitor;
    SuccessResponse.message = 'Visitor created successfully';
    return res.status(StatusCodes.CREATED).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Failed to create visitor';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function getVisitors(req, res) {
  try {
    const { id: userId, roleId } = req.user;
    const visitors = await visitorService.getAllVisitors(req.query, userId, roleId);
    SuccessResponse.data = visitors;
    SuccessResponse.message = 'Visitors fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    ErrorResponse.error = error;
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}

export async function bookNow(req, res) {
  try {
    const {
      tenantId,
      fullName,
      contactNumber,
      email,
      idProof,
      idNumber,
      propertyId,
      ownerId,
      roomType,
      bedNumber,
      checkInDate,
      checkOutDate,
      totalAmount,
    } = req.body;

    // Calculate duration in days
    // const checkIn = new Date(checkInDate);
    // const checkOut = new Date(checkOutDate);
    // const durationDays = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));

    const booking = await prisma.booking.create({
      data: {
        tenantId,
        fullName,
        contactNumber,
        email,
        idProof,
        idNumber,
        propertyId,
        ownerId,
        bedNumber,
        roomType,
        // checkInDate: checkIn,
        // checkOutDate: checkOut,
        // durationDays,
        totalAmount,
        paymentStatus: "Pending",
        bookingStatus: "Confirmed",
      },
    });

    return res.status(201).json({
      success: true,
      message: "Booking successful",
      bookingId: booking.id,
      // redirectUrl: `/payment?bookingId=${booking.id}`,
    });

  } catch (error) {
    console.error("Booking error:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while creating booking",
    });
  }

}
