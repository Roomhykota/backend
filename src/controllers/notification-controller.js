import { StatusCodes } from 'http-status-codes';
import { getFilteredNotifications as getFilteredNotificationsService } from '../services/notification-service.js';

/**
 * Get filtered notifications by type and userId with pagination
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const getFilteredNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const userId = req.user.id;

    // Validate required parameters
    if (!userId) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'userId is required',
        data: null,
      });
    }

    // Get filtered notifications using service
    const responseData = await getFilteredNotificationsService({
      userId,
      page,
      limit,
    });

    return res.status(StatusCodes.OK).json({
      success: true,
      message: 'Notifications retrieved successfully',
      data: responseData,
    });
  } catch (error) {
    console.error('Error fetching filtered notifications:', error);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: 'Internal server error',
      data: null,
    });
  }
};
