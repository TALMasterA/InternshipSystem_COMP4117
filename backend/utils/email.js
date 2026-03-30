const nodemailer = require('nodemailer');

/**
 * Sends an email using Nodemailer.
 * Requires SMTP environment variables to be set.
 * @param {object} options
 * @param {string} options.to Recipient email address.
 * @param {string} options.subject Email subject.
 * @param {string} options.text Email body (plain text).
 * @returns {Promise<void>}
 * @throws {Error} If SMTP is not configured or if sending fails.
 */
async function sendEmail({ to, subject, text }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error('Email (SMTP) service is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in your environment variables.');
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT) || 587,
    secure: parseInt(SMTP_PORT) === 465, // true for 465, false for other ports
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: SMTP_FROM || SMTP_USER,
    to,
    subject,
    text,
  });
}

module.exports = { sendEmail };
