import express from 'express';
import { createPayment, deletePayment, getAllPayments, getPayment, updatePaymentStatus } from '../../controllers/payment-controller.js';
import { getTransactions, handlePaymentCallback, initiatePayment, initiatePaymentFromProductPage } from '../../controllers/txn-controller.js';
import { validatePaymentInitiate } from '../../middlewares/payment-validator.js';
import accessTokenAutoRefresh from '../../middlewares/accessTokenAutoRefresh.js';
import passport from 'passport';
import { checkPermission } from '../../middlewares/permission-middleware.js';

const router = express.Router();

/**
 * Payment routes
 */
// Add_Payment
router.post('/payment', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment.create'), createPayment);
// View_Payment
router.get('/payments', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment.read'), getAllPayments);
// View_Payment
router.get('/payment/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment.read'), getPayment);
// Delete_Payment
router.delete('/payment/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment.delete'), deletePayment);
// Edit_Payment
router.patch('/payment/:id', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('payment.update'), updatePaymentStatus);

/**
 * Transaction routes
 */
// View_Transaction filtered by propertyId
router.get('/transactions', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), checkPermission('transaction.read'), getTransactions);

/**
 * Payment processing routes
 */
router.post('/payment/initiate', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), validatePaymentInitiate, initiatePayment);
router.post('/payment/initiate2', accessTokenAutoRefresh, passport.authenticate('jwt', { session: false }), validatePaymentInitiate, initiatePaymentFromProductPage);
router.post('/payment/callback/:txnId', handlePaymentCallback);

export default router; 