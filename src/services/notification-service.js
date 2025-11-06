import { PrismaClient, NotificationType } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Get filtered notifications by type and userId with pagination
 * @param {Object} params - Filter parameters
 * @param {string} params.userId - User ID to filter notifications
 * @param {number} params.page - Page number for pagination
 * @param {number} params.limit - Number of items per page
 * @returns {Promise<Object>} Paginated notifications with metadata
 */
export const getFilteredNotifications = async ({ userId, page = 1, limit = 10 }) => {
  try {
    const pageNumber = parseInt(page, 10) || 1;
    const limitNumber = parseInt(limit, 10) || 10;
    const offset = (pageNumber - 1) * limitNumber;

    // Build the where clause for filtering
    const whereClause = {
      userId: userId,
      type: NotificationType.QUOTE_REQUEST,
    };

    // Get total count for pagination
    const totalCount = await prisma.notification.count({
      where: whereClause,
    });

    // Get notifications with pagination
    const notifications = await prisma.notification.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc',
      },
      skip: offset,
      take: limitNumber,
      include: {
        quoteRequest: {
          include: {
            tenant: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
              },
            },
            responses: {
              include: {
                owner: true,
                chatRoom: true,
              },
            },
          },
        },
      },
    });

    return {
      totalResults: totalCount,
      totalPages: Math.ceil(totalCount / limitNumber),
      currentPage: pageNumber,
      data: notifications,
    };
  } catch (error) {
    console.error('Error in getFilteredNotifications service:', error);
    throw error;
  }
};
