import express from 'express';
import {
  createPaymentAmount,
  getAllPaymentAmounts,
  getPaymentAmountById,
  updatePaymentAmount,
  deletePaymentAmount,
  getPaymentAmountByType,
  getPaymentAmountTypes
} from '../../controllers/payment-amount-controller.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

// Public routes (no authentication required)
router.get('/payment-amount-types', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment-amount.read'), getPaymentAmountTypes); // Get all payment amount types
router.get('/payment-amount-type/:type', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment-amount.read'), getPaymentAmountByType);

// Protected routes (super admin only)

// CRUD operations for payment amounts
router.post('/payment-amount', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment-amount.create'), createPaymentAmount);
router.get('/payment-amounts', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment-amount.read'), getAllPaymentAmounts);
router.get('/payment-amount/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment-amount.read'), getPaymentAmountById);
router.put('/payment-amount/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment-amount.update'), updatePaymentAmount);
router.delete('/payment-amount/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment-amount.delete'), deletePaymentAmount);

export default router;