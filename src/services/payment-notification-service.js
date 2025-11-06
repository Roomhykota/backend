import prisma from '../utils/database/connect.js';
import moment from 'moment';
import { sendEmail } from '../utils/Email/email.js';
import { paymentInvoiceEmail } from '../templates/paymentInvoiceEmail.js';
import { generatePaymentInvoicePDF } from '../utils/pdf/invoice.js';
import { ServerConfig } from '../config/index.js';

/**
 * Send payment invoice emails to tenant, owner, and Roomhy team.
 * This function fetches all necessary context and sends emails with a PDF invoice attached.
 *
 * @param {Object} params
 * @param {string} params.paymentId
 * @param {number} params.amount
 * @param {string} params.status
 * @param {string} params.transactionId
 * @param {string} params.propertyId
 * @param {string} params.tenantId
 * @param {string} [params.ownerId]
 * @param {string} [params.paymentType]
 * @param {string} [params.rentMonth]
 */
export async function sendPaymentNotifications(params) {
  const {
    paymentId,
    amount,
    status,
    transactionId,
    propertyId,
    tenantId,
    ownerId: ownerIdInput,
    paymentType,
    rentMonth,
  } = params;

  // Fetch property including owner
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: { name: true, address: true, ownerId: true },
  });
  const resolvedOwnerId = ownerIdInput || property?.ownerId;

  // Fetch parties
  const [tenant, owner] = await Promise.all([
    prisma.user.findUnique({ where: { id: tenantId }, select: { firstName: true, lastName: true, email: true } }),
    resolvedOwnerId ? prisma.user.findUnique({ where: { id: resolvedOwnerId }, select: { firstName: true, lastName: true, email: true } }) : Promise.resolve(null),
  ]);

  const now = moment();
  const issueDate = now.format('YYYY-MM-DD');
  const invoiceNumber = `INV-${now.format('YYYYMMDD')}-${(paymentId || transactionId || '').toString().slice(-6).toUpperCase()}`;

  const pdfBuffer = await generatePaymentInvoicePDF({
    invoiceNumber,
    issueDate,
    tenantName: `${tenant?.firstName || ''} ${tenant?.lastName || ''}`.trim(),
    tenantEmail: tenant?.email,
    ownerName: `${owner?.firstName || ''} ${owner?.lastName || ''}`.trim(),
    ownerEmail: owner?.email,
    propertyName: property?.name,
    propertyAddress: property?.address,
    amount,
    paymentStatus: status,
    paymentType,
    transactionId,
    rentMonth,
  });

  const attachments = [
    { filename: `${invoiceNumber}.pdf`, content: pdfBuffer },
  ];

  const tenantEmailHtml = paymentInvoiceEmail({
    title: 'Your Payment Invoice',
    salutation: 'Dear',
    recipientName: tenant ? `${tenant.firstName || ''} ${tenant.lastName || ''}`.trim() : 'Tenant',
    amount,
    paymentDate: issueDate,
    paymentStatus: status,
    propertyName: property?.name,
    propertyAddress: property?.address,
    transactionId,
    paymentType,
    rentMonth,
  });

  const ownerEmailHtml = paymentInvoiceEmail({
    title: 'Tenant Payment Invoice',
    salutation: 'Hello',
    recipientName: owner ? `${owner.firstName || ''} ${owner.lastName || ''}`.trim() : 'Owner',
    amount,
    paymentDate: issueDate,
    paymentStatus: status,
    propertyName: property?.name,
    propertyAddress: property?.address,
    transactionId,
    paymentType,
    rentMonth,
  });

  const roomhyRecipient = ServerConfig.ROOMHY_EMAIL || "hello@roomhy.com";
  const internalEmailHtml = paymentInvoiceEmail({
    title: 'Payment Recorded',
    salutation: 'Hi Team',
    recipientName: 'Roomhy',
    amount,
    paymentDate: issueDate,
    paymentStatus: status,
    propertyName: property?.name,
    propertyAddress: property?.address,
    transactionId,
    paymentType,
    rentMonth,
  });

  await Promise.allSettled([
    tenant?.email ? sendEmail(tenant.email, 'Roomhy - Payment Invoice', tenantEmailHtml, { attachments }) : Promise.resolve(),
    owner?.email ? sendEmail(owner.email, 'Roomhy - Tenant Payment Invoice', ownerEmailHtml, { attachments }) : Promise.resolve(),
    roomhyRecipient ? sendEmail(roomhyRecipient, 'Roomhy - Payment Recorded', internalEmailHtml, { attachments }) : Promise.resolve(),
  ]);
} 