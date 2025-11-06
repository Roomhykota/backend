import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import prisma from '../utils/database/connect.js';
import { LocationService, PropertyService } from './index.js';

class SocketIOService {
  constructor() {
    this.io = null;
    this.connectedUsers = new Map(); // userId -> socket
    this.userRooms = new Map(); // userId -> Set of roomIds
    this.typingUsers = new Map(); // roomId -> Set of typing userIds
    this.locationService = new LocationService();
    this.propertyService = new PropertyService();
  }

  /**
   * Initialize Socket.IO service
   * @param {Server} server - HTTP server instance
   * @param {Object} corsOptions - CORS configuration
   */
  initialize(server, corsOptions) {
    this.io = new Server(server, {
      cors: corsOptions,
      path: '/socket.io/',
      transports: ['polling', 'websocket'],
      allowEIO3: true,
    });

    this.setupMiddleware();
    this.setupEventHandlers();

    console.log('💬 Socket.IO service initialized');
  }

  /**
   * Setup Socket.IO middleware for authentication
   */
  setupMiddleware() {
    // Authentication middleware
    this.io.use(async (socket, next) => {
      try {
        const accessToken = socket.handshake.auth.accessToken;
        const appType = socket.handshake.auth.appType || 'web';
        const refreshToken = socket.handshake.auth.refreshToken;

        if (!accessToken) {
          return next(new Error('Authentication token required'));
        }

        const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_TOKEN_SECRET_KEY);
        const user = await prisma.user.findUnique({
          where: { id: decoded.id },
          select: { id: true, firstName: true, lastName: true, email: true, role: { select: { name: true } } },
        });

        if (!user) {
          return next(new Error('User not found'));
        }

        socket.user = user;
        next();
      } catch (error) {
        console.error('Socket authentication error:', error);
        next(new Error('Authentication failed'));
      }
    });
  }

  /**
   * Setup all Socket.IO event handlers
   */
  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`✅ User connected: ${socket.user.id} (${socket.user?.firstName})`);

      this.handleConnection(socket);
      this.setupChatEvents(socket);
      this.setupChatRequestEvents(socket);
      this.setupPresenceEvents(socket);
      this.setupUtilityEvents(socket);
    });
  }

  /**
   * Handle initial connection
   * @param {Socket} socket - Socket instance
   */
  handleConnection(socket) {
    // Store user connection
    this.connectedUsers.set(socket.user.id, socket);
    this.userRooms.set(socket.user.id, new Set());

    // Join user's personal room for notifications
    socket.join(socket.user.id);

    // Update user status to online
    this.updateUserStatus(socket.user, true);

    // Emit user online to all connected users
    socket.broadcast.emit('userOnline', {
      userId: socket.user.id,
      firstName: socket.user.firstName,
      lastName: socket.user.lastName,
      timestamp: new Date().toISOString(),
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      this.handleDisconnection(socket, reason);
    });
  }

  /**
   * Setup chat-related events
   * @param {Socket} socket - Socket instance
   */
  setupChatEvents(socket) {
    // Join chat room
    socket.on('joinRoom', async (data) => {
      // Handle both data formats: { chatRoomId: '...' } or just '...'
      let chatRoomId;
      if (typeof data === 'string') {
        chatRoomId = data;
      } else if (data && data.chatRoomId) {
        chatRoomId = data.chatRoomId;
      } else {
        socket.emit('error', { message: 'Invalid chat room ID format' });
        return;
      }

      try {
        const chatRoom = await prisma.chatRoom.findUnique({
          where: { id: chatRoomId },
          include: {
            tenant: { select: { id: true, firstName: true, lastName: true, email: true } },
            owner: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        });

        if (!chatRoom) {
          socket.emit('error', { message: 'Chat room not found' });
          return;
        }

        // Verify user has access to this room
        if (chatRoom.tenantId !== socket.user.id && chatRoom.ownerId !== socket.user.id) {
          socket.emit('error', { message: 'Access denied to this chat room' });
          return;
        }

        socket.join(chatRoomId);
        this.userRooms.get(socket.user.id).add(chatRoomId);

        // Mark existing messages as read when joining room
        await this.markMessagesAsRead(chatRoomId, socket.user.id);

        socket.emit('roomJoined', { chatRoomId: chatRoomId, success: true });
        console.log(`👤 ${socket.user.firstName} joined room ${chatRoomId}`);
      } catch (error) {
        console.error('Error joining room:', error);
        socket.emit('error', { message: 'Failed to join room' });
      }
    });

    // Leave chat room
    socket.on('leaveRoom', (chatRoomId) => {
      // Expect chatRoomId as string
      if (typeof chatRoomId !== 'string') {
        socket.emit('error', { message: 'Invalid chat room ID format' });
        return;
      }

      socket.leave(chatRoomId);
      this.userRooms.get(socket.user.id)?.delete(chatRoomId);
      socket.emit('roomLeft', { chatRoomId, success: true });
      console.log(`🚪 ${socket.user.firstName} left room ${chatRoomId}`);
    });

    // Send message
    socket.on('sendMessage', async (data) => {
      try {
        // Expect data format: { chatRoomId: 'string', content: 'string', type?: 'TEXT' | 'PAYMENT' }
        const { chatRoomId, content, type = 'TEXT', mid } = data;

        if (typeof chatRoomId !== 'string' || typeof content !== 'string') {
          socket.emit('error', { message: 'Invalid message data format' });
          return;
        }

        // Verify user has access to this room
        const chatRoom = await prisma.chatRoom.findUnique({
          where: { id: chatRoomId },
          include: {
            tenant: { select: { id: true, firstName: true, lastName: true, email: true } },
            owner: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        });

        if (!chatRoom) {
          socket.emit('error', { message: 'Chat room not found' });
          return;
        }

        if (chatRoom.tenantId !== socket.user.id && chatRoom.ownerId !== socket.user.id) {
          socket.emit('error', { message: 'Access denied to this chat room' });
          return;
        }

        // Determine receiver ID
        const receiverId = chatRoom.tenantId === socket.user.id ? chatRoom.ownerId : chatRoom.tenantId;

        // Check if receiver is currently in the room
        const receiverSocket = this.connectedUsers.get(receiverId);
        const isReceiverInRoom = receiverSocket && receiverSocket.rooms.has(chatRoomId);

        // Create message with intelligent isRead setting
        const message = await prisma.message.create({
          data: {
            content,
            senderId: socket.user.id,
            receiverId,
            chatRoomId,
            type: type === 'TEXT' ? 'TEXT' : 'PAYMENT',
            mid,
            // Set isRead based on receiver's room presence
            isRead: isReceiverInRoom,
          },
          include: {
            sender: { select: { id: true, firstName: true, lastName: true, image: true } },
            receiver: { select: { id: true, firstName: true, lastName: true, email: true } },
            chatRoom: {
              include: {
                property: { select: { id: true, name: true, slug: true } },
              },
            },
          },
        });

        // Update chat room's updatedAt
        await prisma.chatRoom.update({
          where: { id: chatRoomId },
          data: { updatedAt: new Date() },
        });

        // Emit message to room
        this.io.to(chatRoomId).emit('newMessage', message);

        // Send notification only if receiver is not in the room
        if (receiverSocket && !isReceiverInRoom) {
          receiverSocket.emit('notification', {
            type: 'CHAT_MESSAGE',
            title: 'New Message',
            message: `You have a new message from ${message.sender.firstName}`,
            chatRoomId: message.chatRoomId,
            sender: message.sender,
          });
        }

        socket.emit('messageSent', { success: true, messageId: message.id });
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Mark message as read
    socket.on('markMessageAsRead', async (messageId) => {
      try {
        // Expect messageId as string
        if (typeof messageId !== 'string') {
          socket.emit('error', { message: 'Invalid message ID format' });
          return;
        }

        const message = await prisma.message.update({
          where: { id: messageId },
          data: { isRead: true },
          include: { chatRoom: true },
        });

        // Emit read receipt to sender
        const senderSocket = this.connectedUsers.get(message.senderId);
        if (senderSocket) {
          senderSocket.emit('messageRead', {
            messageId,
            chatRoomId: message.chatRoomId,
            readBy: socket.user.id,
            timestamp: new Date(),
          });
        }
      } catch (error) {
        console.error('Error marking message as read:', error);
      }
    });

    // Typing indicator
    socket.on('typing', (data) => {
      // Expect data format: { chatRoomId: 'string', isTyping: boolean }
      const { chatRoomId, isTyping } = data;

      if (typeof chatRoomId !== 'string' || typeof isTyping !== 'boolean') {
        socket.emit('error', { message: 'Invalid typing data format' });
        return;
      }

      if (isTyping) {
        this.typingUsers.get(chatRoomId)?.add(socket.user.id) || this.typingUsers.set(chatRoomId, new Set([socket.user.id]));
      } else {
        this.typingUsers.get(chatRoomId)?.delete(socket.user.id);
      }

      socket.to(chatRoomId).emit('userTyping', {
        userId: socket.user.id,
        userName: `${socket.user.firstName} ${socket.user.lastName}`,
        isTyping,
        timestamp: new Date(),
        chatRoomId,
      });
    });
  }

  /**
   * Setup chat request events
   * @param {Socket} socket - Socket instance
   */
  setupChatRequestEvents(socket) {
    // Create chat request
    socket.on('createQuoteRequest', async (data) => {
      try {
        const { route, minPrice, maxPrice, gender, message } = data;

        // Parse route to get city and area
        const routeParts = route.split('/');
        const cityName = routeParts[0] === 'our-properties' ? undefined : routeParts[0];
        const areaName = routeParts[1] === 'our-properties' ? undefined : routeParts[1];

        if (!cityName || cityName === 'undefined') {
          socket.emit('quoteRequestError', { message: 'Select both a city and area to create a chat request. This helps us filter properties for you.' });
          return;
        }

        // Find city and area IDs
        const city = await this.locationService.getLocationByName(cityName, 'CITY');
        const area = areaName ? await this.locationService.getLocationByName(areaName, 'AREA') : null;

        if (!city) {
          socket.emit('quoteRequestError', { message: 'City not found' });
          return;
        }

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
        const properties = await this.propertyService.getAllPropertiesForQuoteRequest(whereClause);

        if (properties.length === 0) {
          socket.emit('error', { message: 'No properties found matching your criteria' });
          return;
        }

        // Create the quote request (this is your chat request) in the database
        const quoteRequest = await prisma.quoteRequest.create({
          data: {
            tenantId: socket.user.id,
            message: message || `New quote request from ${socket.user.firstName} in ${cityName} ${areaName ? `, ${areaName}` : ''}`,
            properties: {
              connect: properties.map((property) => ({ id: property.id })),
            },
          },
          include: {
            tenant: { select: { id: true, firstName: true, lastName: true, image: true } },
            properties: {
              include: {
                owners: { select: { id: true, firstName: true, lastName: true, image: true } },
                area: { select: { name: true, slug: true } },
                city: { select: { name: true, slug: true } },
              },
            },
          },
        });

        // Get unique owner IDs from properties
        const ownerIds = [...new Set(properties.map((property) => property.ownerId))];

        // Create notifications for all property owners in the database
        const notifications = await Promise.all(
          ownerIds.map((ownerId) =>
            prisma.notification.create({
              data: {
                userId: ownerId,
                type: 'QUOTE_REQUEST',
                title: 'New Quote Request',
                message: `You have a new quote request from ${quoteRequest.tenant.firstName}`,
                quoteRequestId: quoteRequest.id,
              },
            }),
          ),
        );

        // Emit real-time notifications to property owners
        ownerIds.forEach((ownerId) => {
          const ownerSocket = this.connectedUsers.get(ownerId);
          if (ownerSocket) {
            ownerSocket.emit('notification', {
              type: 'QUOTE_REQUEST',
              title: 'New Quote Request',
              message: `You have a new quote request from ${socket.user.firstName}`,
              quoteRequestId: quoteRequest.id,
              quoteRequest,
              ownerId,
            });
          }
        });
        // a notification to tenant that quote request has been created
        socket.emit('quoteRequestCreated', {
          success: true,
          quoteRequest,
          message: `Quote request created successfully. ${ownerIds.length} property owners will be notified soon.`,
        });

        console.log(`Quote request created: ${quoteRequest.id} by user ${socket.user.id}`);
      } catch (error) {
        console.error('Error creating quote request:', error);
        socket.emit('error', { message: 'Failed to create quote request' });
      }
    });

    // Respond to chat request
    socket.on('respondToQuoteRequest', async (data) => {
      try {
        const { quoteRequestId, status, message } = data;

        // Verify the owner has a property in the quote request
        const quoteRequest = await prisma.quoteRequest.findUnique({
          where: { id: quoteRequestId },
          include: {
            properties: true,
            tenant: { select: { id: true, firstName: true, lastName: true, image: true } },
          },
        });

        if (!quoteRequest) {
          socket.emit('error', { message: 'Quote request not found' });
          return;
        }

        // Check if owner has any of the properties and get the specific property
        const ownerProperty = await prisma.property.findFirst({
          where: {
            id: { in: quoteRequest.properties.map((p) => p.id) },
            ownerId: socket.user.id,
          },
        });

        if (!ownerProperty) {
          socket.emit('error', { message: 'You do not have permission to respond to this quote request' });
          return;
        }

        // Create quote response
        const quoteResponse = await prisma.quoteResponse.create({
          data: {
            quoteRequestId,
            ownerId: socket.user.id,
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
        if (status === 'ACCEPTED') {
          chatRoom = await this.findOrCreateChatRoom(quoteRequest.tenantId, socket.user.id, ownerProperty.id, quoteRequestId, quoteResponse.id);

          // Notify tenant about acceptance
          await prisma.notification.create({
            data: {
              userId: quoteRequest.tenantId,
              type: 'QUOTE_RESPONSE',
              title: 'Quote Request Accepted',
              message: `Your quote request has been accepted by ${socket.user.firstName}`,
              quoteRequestId: quoteRequestId,
            },
          });

          // Emit socket notification to tenant
          const tenantSocket = this.connectedUsers.get(quoteRequest.tenantId);
          if (tenantSocket) {
            tenantSocket.emit('notification', {
              type: 'QUOTE_REQUEST_ACCEPTED',
              title: 'Quote Request Accepted',
              message: `Your quote request has been accepted by ${socket.user.firstName}`,
              quoteRequestId: quoteRequestId,
              chatRoomId: chatRoom.id,
              success: true,
            });
          }
          socket.emit('quoteRequestResponded', {
            success: true,
            quoteResponse,
            chatRoom: status === 'ACCEPTED' ? chatRoom : null,
            message: `Quote request ${status.toLowerCase()} successfully`,
          });
        } else {
          // Notify tenant about rejection
          await prisma.notification.create({
            data: {
              userId: quoteRequest.tenantId,
              type: 'QUOTE_RESPONSE',
              title: 'Quote Request Rejected',
              message: `Your quote request has been rejected by ${socket.user.firstName}`,
              quoteRequestId: quoteRequestId,
            },
          });

          // Emit socket notification to tenant
          // const tenantSocket = this.connectedUsers.get(quoteRequest.tenantId);
          // if (tenantSocket) {
          //   tenantSocket.emit('notification', {
          //     type: 'QUOTE_REQUEST_REJECTED',
          //     title: 'Quote Request Rejected',
          //     message: `Your quote request has been rejected by ${socket.user.firstName}`,
          //     quoteRequestId: quoteRequestId,
          //     success: false,
          //   });
          // }

          socket.emit('quoteRequestResponded', {
            success: false,
            quoteResponse,
            chatRoom: null,
            message: `Quote request ${status.toLowerCase()} successfully`,
          });
        }

        console.log(`Quote request ${status.toLowerCase()}: ${quoteRequestId} by owner ${socket.user.id}`);
      } catch (error) {
        console.error('Error responding to quote request:', error);
        socket.emit('error', { message: 'Failed to respond to quote request' });
      }
    });

    // Get chat requests
    socket.on('getChatRequests', async () => {
      try {
        const userId = socket.user.id;
        let chatRequests;

        // Check if user is tenant or owner
        const user = await prisma.user.findUnique({
          where: { id: userId },
          include: { role: true },
        });

        if (user.role.name === 'TENANT') {
          // Get quote requests created by tenant
          chatRequests = await prisma.quoteRequest.findMany({
            where: { tenantId: userId },
            include: {
              tenant: { select: { id: true, firstName: true, lastName: true, image: true } },
              properties: {
                include: {
                  owners: { select: { id: true, firstName: true, lastName: true, image: true } },
                  area: { select: { name: true, slug: true } },
                  city: { select: { name: true, slug: true } },
                },
              },
              responses: {
                include: {
                  owner: { select: { id: true, firstName: true, lastName: true, image: true } },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          });
        } else {
          // Get chat requests for properties owned by user
          const userProperties = await prisma.property.findMany({
            where: { ownerId: userId },
            select: { id: true },
          });

          const propertyIds = userProperties.map((p) => p.id);

          chatRequests = await prisma.quoteRequest.findMany({
            where: {
              properties: {
                some: {
                  id: { in: propertyIds },
                },
              },
            },
            include: {
              tenant: { select: { id: true, firstName: true, lastName: true, image: true } },
              properties: {
                include: {
                  owners: { select: { id: true, firstName: true, lastName: true, image: true } },
                  area: { select: { name: true, slug: true } },
                  city: { select: { name: true, slug: true } },
                },
              },
              responses: {
                include: {
                  owner: { select: { id: true, firstName: true, lastName: true, image: true } },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          });
        }

        socket.emit('quoteRequests', {
          success: true,
          data: chatRequests,
        });
      } catch (error) {
        console.error('Error fetching quote requests:', error);
        socket.emit('error', { message: 'Failed to fetch quote requests' });
      }
    });
  }

  /**
   * Setup presence and utility events
   * @param {Socket} socket - Socket instance
   */
  setupPresenceEvents(socket) {
    // Get online users
    socket.on('getOnlineUsers', () => {
      const onlineUsers = Array.from(this.connectedUsers.keys());
      socket.emit('onlineUsers', { users: onlineUsers });
    });

    // Get user status
    socket.on('getUserStatus', (userId) => {
      // Expect userId as string
      if (typeof userId !== 'string') {
        socket.emit('error', { message: 'Invalid user ID format' });
        return;
      }

      const isOnline = this.connectedUsers.has(userId);
      socket.emit('userStatus', { userId, isOnline });
    });
  }

  /**
   * Setup utility events
   * @param {Socket} socket - Socket instance
   */
  setupUtilityEvents(socket) {
    // Get chat rooms
    socket.on('getChatRooms', async () => {
      try {
        const userId = socket.user.id;

        const chatRooms = await prisma.chatRoom.findMany({
          where: {
            OR: [{ ownerId: userId }, { tenantId: userId }],
          },
          include: {
            tenant: { select: { id: true, firstName: true, lastName: true, email: true, image: true } },
            owner: { select: { id: true, firstName: true, lastName: true, email: true, image: true } },
            property: {
              select: {
                id: true,
                name: true,
                slug: true,
                thumbnail: { select: { secureUrl: true } },
                area: { select: { name: true, slug: true } },
                city: { select: { name: true, slug: true } },
              },
            },
            quoteRequest: { select: { id: true, message: true, createdAt: true } },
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
            const data = {
              ...chatRoom,
              unreadCount,
              isOwner: chatRoom.ownerId === userId,
              otherUser: chatRoom.ownerId === userId ? chatRoom.tenant : chatRoom.owner,
            };
            return data;
          }),
        );

        socket.emit('chatRooms', {
          success: true,
          data: chatRoomsWithUnreadCount,
        });
      } catch (error) {
        console.error('Error fetching chat rooms:', error);
        socket.emit('error', { message: 'Failed to fetch chat rooms' });
      }
    });

    // Get chat messages
    socket.on('getChatMessages', async (data) => {
      try {
        // Handle both data formats: { chatRoomId: '...' } or just '...'
        let chatRoomId;
        if (typeof data === 'string') {
          chatRoomId = data;
        } else if (data && data.chatRoomId) {
          chatRoomId = data.chatRoomId;
        } else {
          socket.emit('error', { message: 'Invalid chat room ID format' });
          return;
        }

        console.log('user to try to get chat messages', socket.user.id, chatRoomId, socket.user.firstName);
        const userId = socket.user.id;

        // Verify user has access to this room
        const chatRoom = await prisma.chatRoom.findUnique({
          where: { id: chatRoomId },
          include: {
            tenant: { select: { id: true, firstName: true, lastName: true, email: true } },
            owner: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        });

        if (!chatRoom) {
          socket.emit('error', { message: 'Chat room not found' });
          return;
        }

        if (chatRoom.tenantId !== userId && chatRoom.ownerId !== userId) {
          socket.emit('error', { message: 'Access denied to this chat room' });
          return;
        }

        // Get messages for the chat room
        const messages = await prisma.message.findMany({
          where: {
            chatRoomId: chatRoomId,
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
            chatRoomId: chatRoomId,
            receiverId: userId,
            isRead: false,
          },
          data: {
            isRead: true,
          },
        });

        socket.emit('chatMessages', {
          success: true,
          data: messages,
        });
      } catch (error) {
        console.error('Error fetching messages:', error);
        socket.emit('error', { message: 'Failed to fetch messages' });
      }
    });
  }

  /**
   * Handle user disconnection
   * @param {Socket} socket - Socket instance
   */
  handleDisconnection(socket) {
    console.log(`👤 ${socket.user.firstName} (${socket.user.role.name}) disconnected: (${socket.user.id})`);

    // Remove user from connected users
    this.connectedUsers.delete(socket.user.id);
    this.userRooms.delete(socket.user.id);

    // Update user status to offline
    this.updateUserStatus(socket.user, false);

    // Emit user offline to all connected users
    socket.broadcast.emit('userOffline', {
      userId: socket.user.id,
      timestamp: new Date(),
    });

    // Remove user from typing indicators
    this.typingUsers.forEach((typingUsers, roomId) => {
      typingUsers.delete(socket.user.id);
      if (typingUsers.size === 0) {
        this.typingUsers.delete(roomId);
      }
    });
  }

  /**
   * Update user online/offline status
   * @param {string} userId - User ID
   * @param {boolean} isOnline - Online status
   */
  async updateUserStatus(user, isOnline) {
    try {
      // You can store this in Redis or database for persistence
      // For now, we'll just log it
      console.log(`👤 User ${user.firstName} (${user.role.name}) is now ${isOnline ? 'online' : 'offline'} (${user.id})`);
    } catch (error) {
      console.error('Error updating user status:', error);
    }
  }

  /**
   * Mark messages as read
   * @param {string} chatRoomId - Chat room ID
   * @param {string} userId - User ID
   */
  async markMessagesAsRead(chatRoomId, userId) {
    try {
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
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }

  /**
   * Find or create chat room for tenant-owner-property combination
   * @param {string} tenantId - Tenant ID
   * @param {string} ownerId - Owner ID
   * @param {string} propertyId - Property ID
   * @param {string} quoteRequestId - Quote request ID
   * @param {string} quoteResponseId - Quote response ID
   * @returns {Object} Chat room object
   */
  async findOrCreateChatRoom(tenantId, ownerId, propertyId, quoteRequestId, quoteResponseId) {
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

  /**
   * Get Socket.IO instance
   * @returns {Server} Socket.IO server instance
   */
  getIO() {
    return this.io;
  }

  /**
   * Get connected users count
   * @returns {number} Number of connected users
   */
  getConnectedUsersCount() {
    return this.connectedUsers.size;
  }

  /**
   * Get user's active rooms
   * @param {string} userId - User ID
   * @returns {Set} Set of room IDs
   */
  getUserRooms(userId) {
    return this.userRooms.get(userId) || new Set();
  }

  /**
   * Check if user is online
   * @param {string} userId - User ID
   * @returns {boolean} Online status
   */
  isUserOnline(userId) {
    return this.connectedUsers.has(userId);
  }
}

export default SocketIOService;
