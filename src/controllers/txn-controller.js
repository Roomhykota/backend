import crypto from 'crypto';
import { payuClient, PAYU_MERCHANT_KEY, PAYU_MERCHANT_SALT } from '../config/payu-config.js';
import { ServerConfig } from '../config/index.js';
import prisma from '../utils/database/connect.js';
import { MessageType, NotificationType, PaymentMode, PaymentStatus, PaymentType, TxnRoute, TxnType } from '@prisma/client';
import TxnService from '../services/txn-service.js';
import PaymentAmountService from '../services/payment-amount-service.js';
import { SuccessResponse } from '../utils/common/success-response.js';
import { ErrorResponse } from '../utils/common/error-response.js';
import { StatusCodes } from 'http-status-codes';
import { PaymentAmountType } from '@prisma/client';
import { sendPaymentNotifications } from '../services/payment-notification-service.js';

const txnService = new TxnService();
const paymentAmountService = new PaymentAmountService();

function generatePayUHash(data) {
  try {
    const hashString = `${PAYU_MERCHANT_KEY}|${data.txnid}|${data.amount}|${data.productinfo}|${data.firstname}|${data.email}|||||||||||${PAYU_MERCHANT_SALT}`;

    return crypto.createHash('sha512').update(hashString).digest('hex');
  } catch (error) {
    console.error('hash generation error:', error);
    throw error;
  }
}

async function initiatePayment(req, res) {
  try {
    const { firstName, email, phone, productInfo, tenantId, ownerId, roomId, propertyId, quoteRequestId } = req.body;

    // Wrap all operations in a transaction
    const result = await prisma.$transaction(async (prismaClient) => {
      // Create a shorter random number
      const randomNum = Math.floor(Math.random() * 9999);
      // Take first 8 chars of tenantId and ownerId to make it shorter
      const shortTenantId = tenantId.substring(0, 8);
      const shortOwnerId = ownerId.substring(0, 8);

      // Generate transaction ID with shorter format
      const txn_id = `PM${randomNum}${shortTenantId}${shortOwnerId}`;

      // Get the dynamic payment amount for initial booking
      let amount;
      try {
        const paymentAmount = await paymentAmountService.getActivePaymentAmountByType(PaymentAmountType.INITIAL_BOOKING_AMOUNT);
        amount = paymentAmount.amount;
      } catch (error) {
        console.error('Failed to get payment amount, using default:', error);
        amount = 500; // Fallback to default amount
      }

      // Store the full ID mapping for later retrieval
      await prismaClient.transactionMapping.create({
        data: {
          txnId: txn_id,
          tenantId: tenantId,
          ownerId: ownerId,
          roomId: roomId,
          propertyId: propertyId,
          quoteRequestId: quoteRequestId,
        },
      });

      // Generate hash for PayU
      const hashString = generatePayUHash({
        txnid: txn_id,
        amount: amount,
        productinfo: productInfo,
        firstname: firstName,
        email: email,
      });
      // Initialize payment
      const paymentData = payuClient.paymentInitiate({
        isAmountFilledByCustomer: false,
        txnid: txn_id,
        amount: amount,
        currency: 'INR',
        productinfo: productInfo,
        firstname: firstName,
        email: email,
        phone: phone,
        surl: `${ServerConfig.API_BASE_URL}/payment/callback/${txn_id}`,
        furl: `${ServerConfig.API_BASE_URL}/payment/callback/${txn_id}`,
        hashString,
        tenantId,
        ownerId,
      });

      return paymentData;
    });
    res.send(result);
  } catch (error) {
    console.error('Payment initiation error:', error);
    res.status(400).send({
      msg: error.message,
      stack: error.stack,
    });
  }
}
async function initiatePaymentFromProductPage(req, res) {
  try {
    const { firstName, email, phone, productInfo, tenantId, ownerId, propertyId, redirect_url } = req.body;

    // Wrap all operations in a transaction
    const result = await prisma.$transaction(async (prismaClient) => {
      // Create a shorter random number
      const randomNum = Math.floor(Math.random() * 9999);
      // Take first 8 chars of tenantId and ownerId to make it shorter
      const shortTenantId = tenantId.substring(0, 8);
      const shortOwnerId = ownerId.substring(0, 8);

      // Generate transaction ID with shorter format
      const txn_id = `PM${randomNum}${shortTenantId}${shortOwnerId}`;

      // Get the dynamic payment amount for initial booking
      let amount;
      try {
        const paymentAmount = await paymentAmountService.getActivePaymentAmountByType(PaymentAmountType.INITIAL_BOOKING_AMOUNT);
        amount = paymentAmount.amount;
      } catch (error) {
        console.error('Failed to get payment amount, using default:', error);
        amount = 500; // Fallback to default amount
      }

      // Store the full ID mapping for later retrieval
      await prismaClient.transactionMapping.create({
        data: {
          txnId: txn_id,
          tenantId: tenantId,
          ownerId: ownerId,
          // roomId: roomId,
          propertyId: propertyId,
          redirectUrl: redirect_url,
        },
      });

      // Generate hash for PayU
      const hashString = generatePayUHash({
        txnid: txn_id,
        amount: amount,
        productinfo: productInfo,
        firstname: firstName,
        email: email,
      });
      // Initialize payment
      const paymentData = payuClient.paymentInitiate({
        isAmountFilledByCustomer: false,
        txnid: txn_id,
        amount: amount,
        currency: 'INR',
        productinfo: productInfo,
        firstname: firstName,
        email: email,
        phone: phone,
        surl: `${ServerConfig.API_BASE_URL}/payment/callback/${txn_id}`,
        furl: `${ServerConfig.API_BASE_URL}/payment/callback/${txn_id}`,
        hashString,
        tenantId,
        ownerId,
      });

      return paymentData;
    });
    res.send(result);
  } catch (error) {
    console.error('Payment initiation error:', error);
    res.status(400).send({
      msg: error.message,
      stack: error.stack,
    });
  }
}

async function handlePaymentCallback(req, res) {
  try {
    const { txnId } = req.params;
    const verified_Data = await payuClient.verifyPayment(txnId);
    const data = verified_Data.transaction_details[txnId];

    // Get the original IDs from the mapping
    const idMapping = await prisma.transactionMapping.findUnique({
      where: { txnId: txnId },
    });

    if (!idMapping) {
      throw new Error('Transaction mapping not found');
    }

    let createdPaymentMinimal;

    // Use transaction to ensure both operations succeed or fail together
    await prisma.$transaction(async (prismaClient) => {
      // Save transaction details
      await prismaClient.transaction.create({
        data: {
          mihpayid: data.mihpayid,
          bankRefNum: data.bank_ref_num,
          amount: parseFloat(data.amt),
          txnId: data.txnid,
          productInfo: data.productinfo,
          firstName: data.firstname,
          bankCode: data.bankcode,
          paymentSource: data.payment_source,
          cardType: data.card_type,
          netAmountDebit: parseFloat(data.net_amount_debit),
          disc: parseFloat(data.disc),
          paymentMode: data.mode,
          pgType: data.PG_TYPE,
          cardNo: data.card_no,
          status: data.status,
          errorMessage: data.error_Message,
          errorCode: data.error_code,
          tenantId: idMapping.tenantId,
          ownerId: idMapping.ownerId,
          roomId: idMapping.roomId ? idMapping.roomId : null, // it is chat room id
          txnRoute: idMapping.roomId ? TxnRoute.CHAT_PAGE : TxnRoute.PRODUCT_PAGE,
          txnType: TxnType.INITIAL_BOOKING,
        },
      });

      // Create payment
      const createdPayment = await prismaClient.payment.create({
        data: {
          amount: parseFloat(data.amt),
          transactionId: data.txnid,
          status: data.status === 'success' ? PaymentStatus.PAID : PaymentStatus.FAILED,
          modeOfPayment: PaymentMode.ONLINE,
          propertyId: idMapping.propertyId,
          userId: idMapping.tenantId,
          paymentType: PaymentType.INITIAL_BOOKING,

        },
      });
      createdPaymentMinimal = createdPayment;
      if (idMapping.roomId) {
        // Create message
        const message = await prismaClient.message.create({
          data: {
            content: data.status === 'success' ? 'Tenant has booked the room successfully' : 'Tenant could not book the room due to some error',
            senderId: idMapping.ownerId,
            receiverId: idMapping.tenantId,
            chatRoomId: idMapping.roomId,
            type: data.status === 'success' ? MessageType.PAYMENT_SUCCESS : MessageType.PAYMENT_FAILED,
          },
          include: {
            sender: true,
            receiver: true,
            chatRoom: {
              include: {
                quoteRequest: true,
              },
            },
          },
        });
        // Send real-time message using Socket.IO
        const io = req.app.get('io');
        if (io) {
          // Emit to both sender and receiver
          io.to(idMapping.roomId).emit('newMessage', message);
        }
        if (idMapping.quoteRequestId) {
          await prismaClient.notification.updateMany({
            where: {
              type: NotificationType.QUOTE_REQUEST,
              quoteRequestId: idMapping.quoteRequestId,
            },
            data: {
              isRead: true,
              dealDone: true,
            },
          });
          await prismaClient.quoteRequest.update({
            where: { id: idMapping.quoteRequestId },
            data: {
              dealDone: true,
            },
          });
        }
      }

      if (data.status === 'success') {
        // Create a new chat room
        // Get the property owner first to check if tenant is already in potentialTenants
        const propertyOwner = await prismaClient.user.findUnique({
          where: { id: idMapping.ownerId },
          include: {
            potentialTenants: true,
          },
        });

        // Check if tenant is already in the potentialTenants list
        const tenantAlreadyAdded = propertyOwner.potentialTenants.some((tenant) => tenant.id === idMapping.tenantId);

        // Only add tenant if not already in the list
        if (!tenantAlreadyAdded) {
          await prismaClient.user.update({
            where: { id: idMapping.ownerId },
            data: {
              potentialTenants: {
                connect: { id: idMapping.tenantId },
              },
            },
          });
        }
      }

      // Clean up the mapping
      await prismaClient.transactionMapping.delete({
        where: { txnId: txnId },
      });
    });

    // Send notifications outside the transaction
    try {
      await sendPaymentNotifications({
        paymentId: createdPaymentMinimal?.id,
        amount: createdPaymentMinimal?.amount,
        status: createdPaymentMinimal?.status,
        transactionId: createdPaymentMinimal?.transactionId,
        propertyId: createdPaymentMinimal?.propertyId,
        tenantId: createdPaymentMinimal?.userId,
        ownerId: idMapping.ownerId,
        paymentType: createdPaymentMinimal?.paymentType,
        rentMonth: createdPaymentMinimal?.rentMonth,
      });
    } catch (notifyErr) {
      console.error('Payment notification failed:', notifyErr);
    }

    // Redirect based on payment status
    let redirectionUrl;
    if (idMapping.roomId) {
      redirectionUrl =
        data.status === 'success' ? `${ServerConfig.FRONTEND_HOST_WEB}/chat/${idMapping.roomId}?status=success` : `${ServerConfig.FRONTEND_HOST_WEB}/chat/${idMapping.roomId}?status=failed`;
    } else {
      redirectionUrl =
        data.status === 'success' ? `${ServerConfig.FRONTEND_HOST_WEB}${idMapping.redirectUrl}?status=success` : `${ServerConfig.FRONTEND_HOST_WEB}${idMapping.redirectUrl}?status=failed`;
    }
    return res.redirect(redirectionUrl);
  } catch (error) {
    console.error('Payment callback error:', error);
    return res.redirect(`${ServerConfig.FRONTEND_HOST_WEB}/payment/error`);
  }
}

async function getTransactions(req, res) {
  try {
    const { id: userId, roleId } = req.user;

    const transactions = await txnService.getAllTransactions(req.query, userId, roleId);
    SuccessResponse.data = transactions;
    SuccessResponse.message = 'Transactions fetched successfully';
    return res.status(StatusCodes.OK).json(SuccessResponse);
  } catch (error) {
    console.error('Transaction retrieval error:', error);
    ErrorResponse.error = error;
    ErrorResponse.message = error.message || 'Failed to fetch transactions';
    return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
  }
}
export { initiatePayment, handlePaymentCallback, getTransactions, initiatePaymentFromProductPage };
