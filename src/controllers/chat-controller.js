import { MessageType } from '@prisma/client';
import prisma from '../utils/database/connect.js';

/**
 * Send message via Socket.IO
 * @param {string} chatRoomId - Chat room ID
 * @param {string} content - Message content
 * @param {string} senderId - Sender user ID
 * @param {string} receiverId - Receiver user ID
 * @param {string} type - Message type
 * @returns {Object} Created message
 */
export async function sendMessageSocket(chatRoomId, content, senderId, receiverId, type = 'TEXT') {
  try {
    // Create message
    const message = await prisma.message.create({
      data: {
        content,
        senderId,
        receiverId,
        chatRoomId,
        type: type === 'text' ? MessageType.TEXT : MessageType.PAYMENT,
      },
      include: {
        sender: { select: { id: true, firstName: true, lastName: true, image: true } },
        receiver: { select: { id: true, firstName: true, lastName: true, image: true } },
        chatRoom: {
          include: {
            property: { select: { id: true, name: true, slug: true } }
          },
        },
      },
    });

    // Update chat room's updatedAt
    await prisma.chatRoom.update({
      where: { id: chatRoomId },
      data: { updatedAt: new Date() }
    });

    return message;
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
}

/**
 * Get chat messages for a room
 * @param {string} chatRoomId - Chat room ID
 * @param {string} userId - User ID
 * @returns {Array} Array of messages
 */
export async function getChatMessagesSocket(chatRoomId, userId) {
  try {
    // Get messages for the chat room
    const messages = await prisma.message.findMany({
      where: {
        chatRoomId,
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      include: {
        sender: { select: { id: true, firstName: true, lastName: true, image: true } },
        receiver: { select: { id: true, firstName: true, lastName: true, image: true } },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Mark messages as read
    await prisma.message.updateMany({
      where: {
        chatRoomId,
        receiverId: userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    return messages;
  } catch (error) {
    console.error('Error fetching messages:', error);
    throw error;
  }
}

/**
 * Get chat rooms for a user
 * @param {string} userId - User ID
 * @returns {Array} Array of chat rooms with unread counts
 */
export async function getChatRoomsSocket(userId) {
  try {
    const chatRooms = await prisma.chatRoom.findMany({
      where: {
        OR: [{ ownerId: userId }, { tenantId: userId }],
      },
      include: {
        tenant: { select: { id: true, firstName: true, lastName: true, image: true } },
        owner: { select: { id: true, firstName: true, lastName: true, image: true } },
        property: {
          select: {
            id: true,
            name: true,
            slug: true,
            thumbnail: true,
            area: { select: { name: true, slug: true } },
          },
        },
        chatRequest: { select: { id: true, message: true, createdAt: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, content: true, type: true, isRead: true, createdAt: true, senderId: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Add unread message count and user context
    const chatRoomsWithUnreadCount = await Promise.all(
      chatRooms.map(async (chatRoom) => {
        const unreadCount = await prisma.message.count({
          where: {
            chatRoomId: chatRoom.id,
            receiverId: userId,
            isRead: false,
          },
        });

        return {
          ...chatRoom,
          unreadCount,
          isOwner: chatRoom.ownerId === userId,
          otherUser: chatRoom.ownerId === userId ? chatRoom.tenant : chatRoom.owner,
        };
      })
    );

    return chatRoomsWithUnreadCount;
  } catch (error) {
    console.error('Error fetching chat rooms:', error);
    throw error;
  }
}

/**
 * Get specific chat room
 * @param {string} chatRoomId - Chat room ID
 * @returns {Object} Chat room details
 */
export async function getChatRoomSocket(chatRoomId) {
  try {
    const chatRoom = await prisma.chatRoom.findUnique({
      where: {
        id: chatRoomId,
      },
      include: {
        tenant: true,
        owner: true,
        property: {
          select: {
            name: true,
            slug: true,
            thumbnail: true,
            area: {
              select: {
                name: true,
                slug: true,
              },
            },
          },
        },
        messages: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
      },
    });

    return chatRoom;
  } catch (error) {
    console.error('Error fetching chat room:', error);
    throw error;
  }
}

/**
 * Mark message as read
 * @param {string} messageId - Message ID
 * @returns {Object} Updated message
 */
export async function markMessageAsRead(messageId) {
  try {
    const message = await prisma.message.update({
      where: { id: messageId },
      data: { isRead: true },
      include: { chatRoom: true }
    });

    return message;
  } catch (error) {
    console.error('Error marking message as read:', error);
    throw error;
  }
}
/**
 * Find or create chat room for tenant-owner-property combination
 * @param {string} tenantId - Tenant ID
 * @param {string} propertyId - Property ID
 * @returns {Object} Chat room object
 */
export async function createQuoteRequestAndResponseandChat(req, res) {
  try {
    const { tenantId, propertyId } = req.body;

    if (!tenantId || !propertyId) {
      return res.status(400).json({
        success: false,
        error: 'tenantId and propertyId are required',
      });
    }

    // Fetch the property to get pricing and owner
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        error: 'Property not found',
      });
    }

    const ownerId = property.ownerId;

    // Use property prices as minPrice and maxPrice
    const minPrice = property.pricePerWithDiscount;
    const maxPrice = property.pricePerWithoutDiscount;

    // Create the quote request
    const quoteRequest = await prisma.quoteRequest.create({
      data: {
        tenantId,
        message: `New quote request for ${property.name}`,
        properties: {
          connect: [{ id: propertyId }],
        },
      },
      include: {
        tenant: true,
        properties: true,
      },
    });

    // Create the quote response with status ACCEPTED
    const quoteResponse = await prisma.quoteResponse.create({
      data: {
        quoteRequestId: quoteRequest.id,
        ownerId,
        status: 'ACCEPTED',
        message: `Automatically accepted quote request for ${property.name}`,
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

    // Check if a chat room already exists for this tenant-owner-property combination
    let chatRoom = await prisma.chatRoom.findFirst({
      where: {
        tenantId,
        ownerId,
        propertyId,
      },
      include: {
        quoteRequest: { select: { id: true, message: true, createdAt: true } },
      },
    });

    if (chatRoom) {
      // Update existing chat room with new quoteRequestId and quoteResponseId
      chatRoom = await prisma.chatRoom.update({
        where: { id: chatRoom.id },
        data: {
          quoteRequestId: quoteRequest.id,
          quoteResponseId: quoteResponse.id,
          updatedAt: new Date(),
        },
        include: {
          tenant: { select: { id: true, firstName: true, lastName: true, email: true } },
          owner: { select: { id: true, firstName: true, lastName: true, email: true } },
          property: { select: { id: true, name: true, address: true } },
        },
      });
    } else {
      // Create new chat room
      chatRoom = await prisma.chatRoom.create({
        data: {
          tenantId,
          ownerId,
          propertyId,
          quoteRequestId: quoteRequest.id,
          quoteResponseId: quoteResponse.id,
        },
        include: {
          tenant: { select: { id: true, firstName: true, lastName: true, email: true } },
          owner: { select: { id: true, firstName: true, lastName: true, email: true } },
          property: { select: { id: true, name: true, address: true } },
        },
      });
    }

    // Notify tenant about acceptance
    await prisma.notification.create({
      data: {
        userId: tenantId,
        type: 'QUOTE_RESPONSE',
        title: 'Quote Request Accepted',
        message: `Your quote request for ${property.name} has been accepted`,
        quoteRequestId: quoteRequest.id,
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        quoteRequest,
        quoteResponse,
        chatRoom,
      },
    });
  } catch (error) {
    console.error('Error in createQuoteRequestAndResponse:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create quote request and response',
    });
  }
}

/**
 * Find or create chat room for tenant-owner-property combination
 * @param {string} tenantId - Tenant ID
 * @param {string} ownerId - Owner ID
 * @param {string} propertyId - Property ID
 * @param {string} chatRequestId - Chat request ID
 * @returns {Object} Chat room object
 */
export async function findOrCreateChatRoom(tenantId, ownerId, propertyId, chatRequestId) {
  try {
    if (!tenantId || !ownerId || !propertyId || !chatRequestId) {
      throw new Error('Missing required parameters for chat room creation');
    }

    // Check for existing chat room
    const existingChatRoom = await prisma.chatRoom.findFirst({
      where: { ownerId, tenantId, propertyId },
      include: { chatRequest: true },
    });

    if (existingChatRoom) {
      // Reuse existing chat room
      const updatedChatRoom = await prisma.chatRoom.update({
        where: { id: existingChatRoom.id },
        data: {
          chatRequestId,
          updatedAt: new Date(),
          status: 'ACTIVE',
        },
        include: { tenant: true, owner: true, property: true },
      });
      
      console.log(`Reusing chat room: ${existingChatRoom.id} for property ${propertyId}`);
      return updatedChatRoom;
    } else {
      // Create new chat room
      const newChatRoom = await prisma.chatRoom.create({
        data: {
          chatRequestId,
          ownerId,
          tenantId,
          propertyId,
          status: 'ACTIVE',
        },
        include: { tenant: true, owner: true, property: true },
      });
      
      console.log(`Created new chat room: ${newChatRoom.id} for property ${propertyId}`);
      return newChatRoom;
    }
  } catch (error) {
    console.error('Error in findOrCreateChatRoom:', error);
    throw error;
  }
}

// Legacy REST API methods (kept for backward compatibility if needed)
export async function sendMessage(req, res) {
  try {
    const { chatRoomId, content, receiverId, type } = req.body;
    const senderId = req.user.id;

    const message = await sendMessageSocket(chatRoomId, content, senderId, receiverId, type);

    res.status(201).json({
      success: true,
      data: message,
    });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send message',
    });
  }
}

export async function getChatMessages(req, res) {
  try {
    const { chatRoomId } = req.params;
    const userId = req.user.id;

    const messages = await getChatMessagesSocket(chatRoomId, userId);

    res.status(200).json({
      success: true,
      data: messages,
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch messages',
    });
  }
}

export async function getChatRooms(req, res) {
  try {
    const userId = req.user.id;

    const chatRooms = await getChatRoomsSocket(userId);

    res.status(200).json({
      success: true,
      data: chatRooms,
    });
  } catch (error) {
    console.error('Error fetching chat rooms:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch chat rooms',
    });
  }
}

export async function getChatRoom(req, res) {
  try {
    const { chatRoomId } = req.params;

    const chatRoom = await getChatRoomSocket(chatRoomId);

    res.status(200).json({
      success: true,
      data: chatRoom,
    });
  } catch (error) {
    console.error('Error fetching chat room:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch chat room',
    });
  }
}



