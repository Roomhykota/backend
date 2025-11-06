import PDFDocument from 'pdfkit';

/**
 * Generate a payment invoice PDF in-memory.
 * @param {Object} data
 * @returns {Promise<Buffer>} Buffer of the generated PDF
 */
export async function generatePaymentInvoicePDF(data) {
  const {
    invoiceNumber,
    issueDate,
    tenantName,
    tenantEmail,
    ownerName,
    ownerEmail,
    propertyName,
    propertyAddress,
    amount,
    paymentStatus,
    paymentType,
    transactionId,
    rentMonth,
  } = data;

  const doc = new PDFDocument({ margin: 50 });
  const chunks = [];

  return await new Promise((resolve, reject) => {
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc
      .fontSize(22)
      .text('Roomhy', { align: 'left' })
      .moveDown(0.3)
      .fontSize(12)
      .fillColor('#666')
      .text('Payment Invoice', { align: 'left' })
      .moveDown(1);

    // Invoice meta
    doc.fillColor('#000');
    doc.fontSize(12);
    doc.text(`Invoice No: ${invoiceNumber}`);
    doc.text(`Issue Date: ${issueDate}`);
    if (transactionId) doc.text(`Transaction ID: ${transactionId}`);
    doc.moveDown(1);

    // Parties
    doc.fontSize(14).text('Billed To', { underline: true });
    doc.fontSize(12);
    doc.text(`${tenantName || ''}`);
    if (tenantEmail) doc.text(tenantEmail);
    doc.moveDown(0.5);

    doc.fontSize(14).text('Property Owner', { underline: true });
    doc.fontSize(12);
    doc.text(`${ownerName || ''}`);
    if (ownerEmail) doc.text(ownerEmail);
    doc.moveDown(0.5);

    doc.fontSize(14).text('Property', { underline: true });
    doc.fontSize(12);
    if (propertyName) doc.text(propertyName);
    if (propertyAddress) doc.text(propertyAddress);
    doc.moveDown(1);

    // Payment summary
    doc.fontSize(14).text('Payment Summary', { underline: true });
    doc.fontSize(12);
    doc.text(`Amount: ₹${Number(amount).toLocaleString('en-IN')}`);
    if (paymentType) doc.text(`Type: ${paymentType}`);
    if (rentMonth) doc.text(`Month: ${rentMonth}`);
    if (paymentStatus) doc.text(`Status: ${paymentStatus}`);
    doc.moveDown(2);

    doc.fontSize(10).fillColor('#666').text('This is a system-generated invoice from Roomhy.');

    doc.end();
  });
} 