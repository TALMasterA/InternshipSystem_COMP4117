const nodemailer = require('nodemailer');
const { EmailClient } = require('@azure/communication-email');

/**
 * Gets the current email configuration status for diagnostics.
 * Supports both Azure Communication Services and SMTP.
 * @returns {{configured: boolean, provider: string, host?: string, port?: number, user?: string, from?: string, acsEndpoint?: string}}
 */
function getEmailConfig() {
  const { 
    SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM,
    AZURE_COMMUNICATION_CONNECTION_STRING, AZURE_EMAIL_SENDER 
  } = process.env;
  
  // Check Azure Communication Services first (preferred for Azure deployments)
  const acsConfigured = !!(AZURE_COMMUNICATION_CONNECTION_STRING && AZURE_EMAIL_SENDER);
  if (acsConfigured) {
    return {
      configured: true,
      provider: 'azure-communication-services',
      from: AZURE_EMAIL_SENDER,
      acsEndpoint: AZURE_COMMUNICATION_CONNECTION_STRING.includes('endpoint=') 
        ? AZURE_COMMUNICATION_CONNECTION_STRING.match(/endpoint=([^;]+)/)?.[1] 
        : 'configured',
    };
  }
  
  // Fall back to SMTP
  const smtpConfigured = !!(SMTP_HOST && SMTP_USER && SMTP_PASS);
  return {
    configured: smtpConfigured,
    provider: smtpConfigured ? 'smtp' : 'none',
    host: SMTP_HOST || null,
    port: parseInt(SMTP_PORT) || 587,
    user: SMTP_USER || null,
    from: SMTP_FROM || SMTP_USER || null,
    // Note: password is intentionally not included for security
  };
}

/**
 * Creates and returns a nodemailer transporter using SMTP env vars.
 * @returns {nodemailer.Transporter}
 * @throws {Error} If SMTP is not configured.
 */
function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error('Email (SMTP) service is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in your environment variables.');
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT) || 587,
    secure: parseInt(SMTP_PORT) === 465, // true for 465, false for other ports
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

/**
 * Sends an email using Azure Communication Services.
 * @param {object} options
 * @param {string} options.to Recipient email address.
 * @param {string} options.subject Email subject.
 * @param {string} options.text Email body (plain text).
 * @returns {Promise<void>}
 * @throws {Error} If Azure Communication Services is not configured or sending fails.
 */
async function sendEmailViaAzure({ to, subject, text }) {
  const { AZURE_COMMUNICATION_CONNECTION_STRING, AZURE_EMAIL_SENDER } = process.env;
  
  if (!AZURE_COMMUNICATION_CONNECTION_STRING || !AZURE_EMAIL_SENDER) {
    throw new Error('Azure Communication Services is not configured. Set AZURE_COMMUNICATION_CONNECTION_STRING and AZURE_EMAIL_SENDER.');
  }

  const emailClient = new EmailClient(AZURE_COMMUNICATION_CONNECTION_STRING);
  
  const message = {
    senderAddress: AZURE_EMAIL_SENDER,
    content: {
      subject: subject,
      plainText: text,
    },
    recipients: {
      to: [{ address: to }],
    },
  };

  // Send email and wait for completion
  const poller = await emailClient.beginSend(message);
  const result = await poller.pollUntilDone();
  
  if (result.status !== 'Succeeded') {
    throw new Error(`Azure email failed with status: ${result.status}`);
  }
}

/**
 * Sends an email using Nodemailer (SMTP).
 * @param {object} options
 * @param {string} options.to Recipient email address.
 * @param {string} options.subject Email subject.
 * @param {string} options.text Email body (plain text).
 * @returns {Promise<void>}
 * @throws {Error} If SMTP is not configured or if sending fails.
 */
async function sendEmailViaSMTP({ to, subject, text }) {
  const transporter = createTransporter();
  const { SMTP_FROM, SMTP_USER } = process.env;

  await transporter.sendMail({
    from: SMTP_FROM || SMTP_USER,
    to,
    subject,
    text,
  });
}

/**
 * Sends an email using the best available provider (Azure Communication Services or SMTP).
 * Requires either Azure Communication Services or SMTP environment variables to be set.
 * @param {object} options
 * @param {string} options.to Recipient email address.
 * @param {string} options.subject Email subject.
 * @param {string} options.text Email body (plain text).
 * @returns {Promise<void>}
 * @throws {Error} If no email service is configured or if sending fails.
 */
async function sendEmail({ to, subject, text }) {
  const config = getEmailConfig();
  
  if (!config.configured) {
    throw new Error('No email service configured. Set either AZURE_COMMUNICATION_CONNECTION_STRING + AZURE_EMAIL_SENDER, or SMTP_HOST + SMTP_USER + SMTP_PASS.');
  }
  
  if (config.provider === 'azure-communication-services') {
    await sendEmailViaAzure({ to, subject, text });
  } else {
    await sendEmailViaSMTP({ to, subject, text });
  }
}

/**
 * Formats a date as "DD Month YYYY" (e.g., "30 March 2026").
 * @param {Date} date
 * @returns {string}
 */
function formatEmailDate(date) {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Sends an enrollment notification email to a newly created user.
 * This is called automatically when a user is added to the system.
 * @param {object} options
 * @param {string} options.to Recipient email address.
 * @param {string} options.name User's name (optional, defaults to 'Student').
 * @param {string} options.userId User's 8-digit ID.
 * @returns {Promise<{success: boolean, error?: string, sentFrom?: string, provider?: string}>}
 */
async function sendEnrollmentEmail({ to, name, userId }) {
  const config = getEmailConfig();
  
  // If no email service is configured, log warning and return gracefully (don't block user creation)
  if (!config.configured) {
    console.warn('[email] No email service configured — skipping enrollment notification email to', to);
    console.warn('[email] To enable emails, set either:');
    console.warn('[email]   - Azure: AZURE_COMMUNICATION_CONNECTION_STRING + AZURE_EMAIL_SENDER');
    console.warn('[email]   - SMTP: SMTP_HOST + SMTP_USER + SMTP_PASS');
    return { success: false, error: 'Email service not configured' };
  }

  const displayName = name || 'Student';
  const emailDate = formatEmailDate(new Date());

  const subject = 'Welcome to the HKBU Internship System - You Are Now Enrolled';
  const text = `Dear ${displayName} (${userId}),

Welcome to the HKBU Innovation in Health and Social Well-Being Programme Internship System!

You have been successfully enrolled into the internship system. You can now log in and start your internship application.

To access the system, please visit the internship portal and log in using your registered email address and password.

If you have any questions or need assistance, please contact the Programme Office.

Best regards,
HKBU Innovation in Health and Social Well-Being Programme
${emailDate}`;

  try {
    await sendEmail({ to, subject, text });
    console.log(`[email] Enrollment notification sent to ${to} via ${config.provider} (from: ${config.from})`);
    return { success: true, sentFrom: config.from, provider: config.provider };
  } catch (err) {
    console.error(`[email] Failed to send enrollment email to ${to}:`, err.message);
    if (config.provider === 'azure-communication-services') {
      console.error(`[email] Azure config: endpoint=${config.acsEndpoint}, sender=${config.from}`);
    } else {
      console.error(`[email] SMTP config: host=${config.host}, port=${config.port}, user=${config.user}`);
    }
    return { success: false, error: err.message };
  }
}

module.exports = { 
  sendEmail, 
  sendEmailViaAzure,
  sendEmailViaSMTP,
  sendEnrollmentEmail, 
  formatEmailDate, 
  getEmailConfig 
};
