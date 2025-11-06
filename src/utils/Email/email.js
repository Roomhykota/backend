import { EmailConfig } from '../../config/index.js';

/**
 * Sends an email using Nodemailer.
 * @param {string|string[]} to - Recipient email address(es)
 * @param {string} subject - Email subject
 * @param {string} message - HTML email content
 * @param {object} [options] - Optional nodemailer options (cc, bcc, attachments, replyTo, etc.)
 * @returns {Promise<Object>} Email send result
 */
async function sendEmail(to, subject, message, options = {}) {
  try {
    const result = await EmailConfig.transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: to,
      subject: subject,
      html: message,
      ...options,
    });
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('Email send error:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
}

export { sendEmail };
