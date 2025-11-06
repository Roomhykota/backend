/**
 * Generates a rent reminder email HTML.
 * @param {Object} params
 * @param {string} params.firstName
 * @param {string} params.lastName
 * @param {string} params.dueDate
 * @param {string|number} params.amount
 * @returns {string} HTML email body
 */
export function rentReminderEmail({ firstName, lastName, dueDate, amount }) {
  return `
    <div style="font-family: Arial, sans-serif; color: #222;">
      <h2>Rent Payment Reminder</h2>
      <p>Dear ${firstName || ''} ${lastName || ''},</p>
      <p>This is a friendly reminder that your rent of <strong>₹${amount}</strong> is due on <strong>${dueDate}</strong>.</p>
      <p>Please ensure timely payment to avoid any late fees.</p>
      <p>If you have already paid, please ignore this message.</p>
      <br>
      <p>Thank you,<br>Roomhy Team</p>
    </div>
  `;
} 