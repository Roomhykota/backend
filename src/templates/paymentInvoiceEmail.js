export function paymentInvoiceEmail({
  title = 'Payment Invoice',
  salutation = 'Hello',
  recipientName = '',
  amount,
  paymentDate,
  paymentStatus,
  propertyName,
  propertyAddress,
  transactionId,
  paymentType,
  rentMonth,
}) {
  return `
    <div style="font-family: Arial, sans-serif; color: #222; max-width: 640px; margin: 0 auto;">
      <h2 style="margin-bottom: 8px;">${title}</h2>
      <p>${salutation} ${recipientName},</p>
      <p>We have recorded your payment${paymentStatus ? ` with status <strong>${paymentStatus}</strong>` : ''} for <strong>${propertyName || ''}</strong>.</p>
      <ul>
        <li><strong>Amount:</strong> ₹${Number(amount).toLocaleString('en-IN')}</li>
        ${paymentDate ? `<li><strong>Payment Date:</strong> ${paymentDate}</li>` : ''}
        ${transactionId ? `<li><strong>Transaction ID:</strong> ${transactionId}</li>` : ''}
        ${paymentType ? `<li><strong>Type:</strong> ${paymentType}</li>` : ''}
        ${rentMonth ? `<li><strong>Month:</strong> ${rentMonth}</li>` : ''}
        ${propertyAddress ? `<li><strong>Address:</strong> ${propertyAddress}</li>` : ''}
      </ul>
      <p>The invoice PDF is attached for your records.</p>
      <br>
      <p>Thank you,<br>Roomhy Team</p>
    </div>
  `;
} 