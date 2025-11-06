import { LocationService, PropertyService } from '../services/index.js';
import prisma from '../utils/database/connect.js';

const locationService = new LocationService();
const propertyService = new PropertyService();

/**
 * Find or create chat room for tenant-owner-property combination
 */
async function findOrCreateChatRoom(tenantId, ownerId, propertyId, quoteRequestId, quoteResponseId) {
  try {
    if (!tenantId || !ownerId || !propertyId || !quoteRequestId || !quoteResponseId) {
      throw new Error('Missing required parameters for chat room creation');
    }

    // Check for existing chat room
    const existingChatRoom = await prisma.chatRoom.findFirst({
      where: { ownerId, tenantId, propertyId },
      include: {
        quoteRequest: { select: { id: true, message: true, createdAt: true } },
      },
    });

    if (existingChatRoom) {
      // Reuse existing chat room
      const updatedChatRoom = await prisma.chatRoom.update({
        where: { id: existingChatRoom.id },
        data: {
          quoteRequestId,
          quoteResponseId,
          updatedAt: new Date(),
        },
        include: {
          tenant: { select: { id: true, firstName: true, lastName: true, email: true } },
          owner: { select: { id: true, firstName: true, lastName: true, email: true } },
          property: { select: { id: true, name: true, address: true } },
        },
      });

      console.log(`Reusing chat room: ${existingChatRoom.id} for property ${propertyId}`);
      return updatedChatRoom;
    } else {
      // Create new chat room
      const newChatRoom = await prisma.chatRoom.create({
        data: {
          quoteRequestId,
          quoteResponseId,
          ownerId,
          tenantId,
          propertyId,
        },
        include: {
          tenant: { select: { id: true, firstName: true, lastName: true, email: true } },
          owner: { select: { id: true, firstName: true, lastName: true, email: true } },
          property: { select: { id: true, name: true, address: true } },
        },
      });

      console.log(`Created new chat room: ${newChatRoom.id} for property ${propertyId}`);
      return newChatRoom;
    }
  } catch (error) {
    console.error('Error in findOrCreateChatRoom:', error);
    throw error;
  }
}
export async function createQuoteRequest(req, res) {
  try {
    const tenantId = req.user.id;
    const { route, minPrice, maxPrice, gender } = req.body.filters;

    // Parse route to get city and area
    const routeParts = route.split('/');
    const cityName = routeParts[0];
    const areaName = routeParts[1];
    // Find city and area IDs
    const city = await locationService.getLocationByName(cityName, 'CITY');
    const area = areaName ? await locationService.getLocationByName(areaName, 'AREA') : null;

    // Build the where clause for property search
    const whereClause = {
      status: 'APPROVED',
      ...(city && { cityId: city.id }),
      ...(area && { areaId: area.id }),
      ...(gender && gender.length > 0 && { gender }),
      ...(minPrice &&
        maxPrice && {
          OR: [{ pricePerWithDiscount: { gte: parseFloat(minPrice), lte: parseFloat(maxPrice) } }, { pricePerWithoutDiscount: { gte: parseFloat(minPrice), lte: parseFloat(maxPrice) } }],
        }),
    };

    // Find matching properties
    const properties = await propertyService.getAllPropertiesForQuoteRequest(whereClause);

    // Create the quote request
    const quoteRequest = await prisma.quoteRequest.create({
      data: {
        tenantId,
        message: `New quote request from ${req.user.name} in ${cityName} ${areaName ? `, ${areaName}` : ''}`,
        properties: {
          connect: properties.map((property) => ({ id: property.id })),
        },
      },
      include: {
        tenant: true,
        properties: true,
      },
    });

    // Get unique owner IDs from properties
    const ownerIds = [...new Set(properties.map((property) => property.ownerId))];

    // Find all property owners
    const matchingOwners = await prisma.user.findMany({
      where: {
        id: {
          in: ownerIds,
        },
        role: {
          name: 'PROPERTY_OWNER',
        },
      },
    });

    // Send notifications to matching property owners
    for (const owner of matchingOwners) {
      await prisma.notification.create({
        data: {
          userId: owner.id,
          type: 'QUOTE_REQUEST',
          title: 'New Quote Request',
          message: `You have received a new quote request for your property`,
          quoteRequestId: quoteRequest.id,
        },
      });

      const io = req.app.get('io');

      if (io) {
        io.emit('notification', {
          type: 'QUOTE_REQUEST',
          quoteRequestId: quoteRequest.id,
          owner: owner.id,
          tenant: quoteRequest.tenant.firstName,
        });
      }
    }

    res.status(201).json({
      success: true,
      data: {
        quoteRequest,
        properties,
      },
    });
  } catch (error) {
    console.error('Error creating quote request:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create quote request',
    });
  }
}

export async function respondToQuoteRequest(req, res) {
  try {
    const { status, message, quoteRequestId } = req.body;
    const ownerId = req.user.id;

    // Verify the owner has a property in the quote request
    const quoteRequest = await prisma.quoteRequest.findUnique({
      where: { id: quoteRequestId },
      include: {
        properties: true,
        tenant: { select: { id: true, firstName: true, lastName: true, image: true } },
      },
    });

    if (!quoteRequest) {
      return res.status(404).json({
        success: false,
        error: 'Quote request not found',
      });
    }

    // Check if owner has any of the properties and get the specific property
    const ownerProperty = await prisma.property.findFirst({
      where: {
        id: { in: quoteRequest.properties.map((p) => p.id) },
        ownerId: ownerId,
      },
    });

    if (!ownerProperty) {
      return res.status(403).json({
        success: false,
        error: 'You do not have permission to respond to this quote request',
      });
    }

    // Create quote response
    const quoteResponse = await prisma.quoteResponse.create({
      data: {
        quoteRequestId,
        ownerId: ownerId,
        status: status.toUpperCase(),
        message: message || `Quote request ${status.toLowerCase()}`,
      },
      include: {
        owner: { select: { id: true, firstName: true, lastName: true, image: true } },
        quoteRequest: {
          include: {
            tenant: { select: { id: true, firstName: true, lastName: true, image: true } },
          },
        },
      },
    });

    let chatRoom;

    // If accepted, find or create chat room
    if (status.toUpperCase() === 'ACCEPTED') {
      chatRoom = await findOrCreateChatRoom(quoteRequest.tenantId, ownerId, ownerProperty.id, quoteRequestId, quoteResponse.id);

      // Notify tenant about acceptance
      await prisma.notification.create({
        data: {
          userId: quoteRequest.tenantId,
          type: 'QUOTE_RESPONSE',
          title: 'Quote Request Accepted',
          message: `Your quote request has been accepted by ${req.user.firstName}`,
          quoteRequestId: quoteRequestId,
        },
      });

      res.status(200).json({
        success: true,
        data: {
          quoteResponse,
          chatRoom: chatRoom,
          message: `Quote request ${status.toLowerCase()} successfully`,
        },
      });
    } else {
      // Notify tenant about rejection
      await prisma.notification.create({
        data: {
          userId: quoteRequest.tenantId,
          type: 'QUOTE_RESPONSE',
          title: 'Quote Request Rejected',
          message: `Your quote request has been rejected by ${req.user.firstName}`,
          quoteRequestId: quoteRequestId,
        },
      });

      res.status(200).json({
        success: true,
        data: {
          quoteResponse,
          chatRoom: null,
          message: `Quote request ${status.toLowerCase()} successfully`,
        },
      });
    }
  } catch (error) {
    console.error('Error responding to quote request:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to respond to quote request',
    });
  }
}
