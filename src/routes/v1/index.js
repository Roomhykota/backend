import express from 'express';

// Import all route modules
import authRoutes from './auth.js';
import teamRoutes from './team.js';
import enquiryRoutes from './enquiry.js';
import propertyRoutes from './property.js';
import propertyOwnerRoutes from './property-owner.js';
import tenantRoutes from './tenant.js';
import maintenanceRoutes from './maintenance.js';
import paymentRoutes from './payment.js';
import rolePermissionRoutes from './role-permission.js';
import amenityRoutes from './amenity.js';
import locationRoutes from './location.js';
import roomRoutes from './room.js';
import tenantRoomRoutes from './room-tenants.js';
import dashboardRoutes from './dashboard.js';
import visitorRoutes from './visitor.js';
import chatRoutes from './chat.js';
import quoteRequestRoutes from './quote-request.js';
import otpRoutes from './otp.js';
import phoneAuthRoutes from './phone-auth.js';
import paymentAmountRoutes from './payment-amount-routes.js';
import reviewRoutes from './review.js';
import collectionRoutes from './collection.js';
import favoritePropertyRoutes from './favorite-property.js';
import googleRoutes from './google.js';
import notificationRoutes from './notification.js';
const router = express.Router();

/**
 * Mount all route modules
 */
router.use('/', authRoutes);
router.use('/', teamRoutes);
router.use('/', enquiryRoutes);
router.use('/', propertyRoutes);
router.use('/', propertyOwnerRoutes);
router.use('/', tenantRoutes);
router.use('/', maintenanceRoutes);
router.use('/', paymentRoutes);
router.use('/', rolePermissionRoutes);
router.use('/', amenityRoutes);
router.use('/', locationRoutes);
router.use('/', roomRoutes);
router.use('/', tenantRoomRoutes);
router.use('/', dashboardRoutes);
router.use('/', visitorRoutes);
router.use('/', chatRoutes);
router.use('/', quoteRequestRoutes);
router.use('/', otpRoutes);
router.use('/', phoneAuthRoutes);
router.use('/', paymentAmountRoutes);
router.use('/', reviewRoutes);
router.use('/', collectionRoutes);
router.use('/', favoritePropertyRoutes);
router.use('/', googleRoutes);
router.use('/', notificationRoutes);

export default router;
