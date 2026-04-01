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
 * Delay helper — returns a promise that resolves after `ms` milliseconds.
 * @param {number} ms
 * @returns {Promise<void>}
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Sends an email using Azure Communication Services with automatic retry
 * for rate-limit (throttle) errors.
 * Azure ACS returns " - Please try again after N seconds." when throttled.
 * @param {object} options
 * @param {string} options.to Recipient email address.
 * @param {string} options.subject Email subject.
 * @param {string} options.text Email body (plain text).
 * @param {number} [maxRetries=3] Maximum number of retry attempts.
 * @returns {Promise<void>}
 * @throws {Error} If Azure Communication Services is not configured or sending fails after retries.
 */
async function sendEmailViaAzure({ to, subject, text }, maxRetries = 3) {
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

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      const poller = await emailClient.beginSend(message);
      const result = await poller.pollUntilDone();
      
      if (result.status !== 'Succeeded') {
        throw new Error(`Azure email failed with status: ${result.status}`);
      }
      return; // success
    } catch (err) {
      const isThrottled = err.message && err.message.includes('try again after');
      
      if (isThrottled && attempt <= maxRetries) {
        // Parse the retry-after seconds from the error message
        // Azure often says "0 seconds" but actually needs longer, so use minimum 10s
        const retryMatch = err.message.match(/after (\d+) seconds/);
        const waitSeconds = retryMatch ? Math.max(parseInt(retryMatch[1], 10), 10) : 10;
        const waitMs = waitSeconds * 1000 + attempt * 2000; // add progressive back-off
        
        console.warn(`[email] Azure rate-limited sending to ${to} (attempt ${attempt}/${maxRetries + 1}). Retrying in ${waitMs}ms...`);
        await module.exports.delay(waitMs);
        continue;
      }
      
      // Not a throttle error or out of retries — rethrow
      throw err;
    }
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

You have been successfully enrolled in the HKBU Innovation in Health and Social Well-Being Programme Internship System.

You can now log in to the internship portal using your registered email address and password to start your internship application process.

If you have any questions or need assistance, please contact the Programme Office.

Best regards,
HKBU Health and Social Well-Being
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

/**
 * Sends a notification email to PO/teachers when a student submits or resubmits Phase 1.
 * This is called automatically when a student submits the internship form.
 * @param {object} options
 * @param {string} options.poEmail Recipient PO/teacher email address.
 * @param {string} options.poName PO/teacher name (optional, defaults to 'Programme Officer').
 * @param {string} options.studentName Student's name.
 * @param {string} options.studentId Student's ID.
 * @param {string} options.organization Organization name.
 * @param {string} options.position Position title.
 * @param {boolean} options.isResubmission Whether this is a resubmission.
 * @returns {Promise<{success: boolean, error?: string, sentFrom?: string, provider?: string}>}
 */
async function sendPhase1SubmissionNotification({ poEmail, poName, studentName, studentId, organization, position, isResubmission }) {
  const config = getEmailConfig();
  
  // If no email service is configured, log warning and return gracefully
  if (!config.configured) {
    console.warn('[email] No email service configured — skipping Phase 1 submission notification to', poEmail);
    return { success: false, error: 'Email service not configured' };
  }

  const displayPoName = poName || 'Programme Officer';
  const emailDate = formatEmailDate(new Date());
  const actionType = isResubmission ? 'resubmitted' : 'submitted';

  const subject = `Phase 1 Internship Form ${isResubmission ? 'Resubmission' : 'Submission'} - ${studentName} (${studentId})`;
  const text = `Dear ${displayPoName},

A student has ${actionType} their Phase 1 Internship Application Form and requires your review.

Student Details:
- Name: ${studentName}
- Student ID: ${studentId}
- Organization: ${organization}
- Position: ${position}

Please log in to the Internship System to review and approve/reject this submission.

Best regards,
HKBU Health and Social Well-Being
${emailDate}`;

  try {
    await sendEmail({ to: poEmail, subject, text });
    console.log(`[email] Phase 1 ${isResubmission ? 'RESUBMISSION' : 'submission'} notification sent to ${poEmail} via ${config.provider}`);
    return { success: true, sentFrom: config.from, provider: config.provider };
  } catch (err) {
    console.error(`[email] Failed to send Phase 1 notification to ${poEmail}:`, err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Sends Phase 1 submission notifications to all PO/admin users.
 * Adds a stagger delay between sends to avoid Azure rate-limiting.
 * @param {object} submissionData - The submission data containing student info.
 * @param {mongoose.Model} UserModel - The User model to query PO/admin users.
 * @returns {Promise<{sent: number, failed: number, errors: string[]}>}
 */
async function notifyAllPOsOfSubmission(submissionData, UserModel) {
  const { studentName, studentId, organization, position, isResubmission } = submissionData;
  
  // Stagger delay between emails to avoid Azure rate-limiting (ms)
  // Azure free tier allows ~5 emails/minute → need ~12s between sends
  const STAGGER_DELAY_MS = 12000;
  
  try {
    // Find all PO and admin users to notify
    const poUsers = await UserModel.find({ role: { $in: ['po', 'admin'] } }).select('email name').lean();
    
    if (poUsers.length === 0) {
      console.warn('[email] No PO/admin users found to notify about Phase 1 submission');
      return { sent: 0, failed: 0, errors: ['No PO/admin users found'] };
    }

    const results = { sent: 0, failed: 0, errors: [] };

    for (let i = 0; i < poUsers.length; i++) {
      const po = poUsers[i];
      
      // Add a stagger delay between sends (skip delay for the first email)
      if (i > 0) {
        await module.exports.delay(STAGGER_DELAY_MS);
      }
      
      const result = await sendPhase1SubmissionNotification({
        poEmail: po.email,
        poName: po.name,
        studentName,
        studentId,
        organization,
        position,
        isResubmission,
      });

      if (result.success) {
        results.sent++;
      } else {
        results.failed++;
        results.errors.push(`${po.email}: ${result.error}`);
      }
    }

    console.log(`[email] Phase 1 submission notifications: ${results.sent} sent, ${results.failed} failed`);
    return results;
  } catch (err) {
    console.error('[email] Error notifying POs of submission:', err.message);
    return { sent: 0, failed: 0, errors: [err.message] };
  }
}

/**
 * Sends a notification email to a student after PO reviews their Phase 1 submission.
 * Called automatically when PO approves or rejects a submission.
 * @param {object} options
 * @param {string} options.studentEmail Student's email address.
 * @param {string} options.studentName Student's name.
 * @param {string} options.studentId Student's ID.
 * @param {string} options.organization Organization name.
 * @param {string} options.status 'Approved' or 'Rejected'.
 * @param {string} options.feedback PO's feedback message (required for rejection, optional for approval).
 * @param {string} options.reviewerName Name of the PO who reviewed (optional).
 * @returns {Promise<{success: boolean, error?: string, sentFrom?: string, provider?: string}>}
 */
async function sendPhase1ReviewNotification({ studentEmail, studentName, studentId, organization, status, feedback, reviewerName }) {
  const config = getEmailConfig();
  
  // If no email service is configured, log warning and return gracefully
  if (!config.configured) {
    console.warn('[email] No email service configured — skipping Phase 1 review notification to', studentEmail);
    return { success: false, error: 'Email service not configured' };
  }

  const displayName = studentName || 'Student';
  const emailDate = formatEmailDate(new Date());
  const isApproved = status === 'Approved';
  const reviewerInfo = reviewerName ? ` by ${reviewerName}` : '';

  let subject, text;

  if (isApproved) {
    subject = `Phase 1 Internship Application Approved - ${organization}`;
    text = `Dear ${displayName} (${studentId}),

Congratulations! Your Phase 1 Internship Application for "${organization}" has been approved${reviewerInfo}.

You can now proceed to Phase 2 to submit your internship contract/agreement. Please log in to the Internship System and upload your signed contract document.${feedback ? `

Feedback from ${reviewerName || 'Programme Officer'}:
${feedback}` : ''}

If you have any questions, please contact the Programme Office.

Best regards,
HKBU Health and Social Well-Being
${emailDate}`;
  } else {
    // Rejected
    subject = `Phase 1 Internship Application Requires Revision - ${organization}`;
    text = `Dear ${displayName} (${studentId}),

Your Phase 1 Internship Application for "${organization}" requires revision.

Reviewed by: ${reviewerName || 'Programme Officer'}

Feedback:
${feedback || 'Please contact the Programme Office for details.'}

Please review the feedback carefully and resubmit your Phase 1 application form as soon as possible through the Internship System.

If you have any questions, please contact the Programme Office.

Best regards,
HKBU Health and Social Well-Being
${emailDate}`;
  }

  try {
    await sendEmail({ to: studentEmail, subject, text });
    console.log(`[email] Phase 1 review notification (${status}) sent to ${studentEmail} via ${config.provider}`);
    return { success: true, sentFrom: config.from, provider: config.provider };
  } catch (err) {
    console.error(`[email] Failed to send Phase 1 review notification to ${studentEmail}:`, err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Sends a notification email to a single PO/admin when a student submits Phase 2 contract.
 * @param {object} options
 * @param {string} options.poEmail Recipient PO/teacher email address.
 * @param {string} options.poName PO/teacher name (optional).
 * @param {string} options.studentName Student's name.
 * @param {string} options.studentId Student's ID.
 * @param {string} options.organization Organization name.
 * @returns {Promise<{success: boolean, error?: string, sentFrom?: string, provider?: string}>}
 */
async function sendPhase2SubmissionNotification({ poEmail, poName, studentName, studentId, organization }) {
  const config = getEmailConfig();
  if (!config.configured) {
    console.warn('[email] No email service configured — skipping Phase 2 submission notification to', poEmail);
    return { success: false, error: 'Email service not configured' };
  }

  const displayPoName = poName || 'Programme Officer';
  const emailDate = formatEmailDate(new Date());

  const subject = `Phase 2 Contract Submission - ${studentName} (${studentId})`;
  const text = `Dear ${displayPoName},

A student has submitted their Phase 2 Internship Contract/Agreement and requires your review.

Student Details:
- Name: ${studentName}
- Student ID: ${studentId}
- Organization: ${organization}

Please log in to the Internship System to review and approve/reject this contract.

Best regards,
HKBU Health and Social Well-Being
${emailDate}`;

  try {
    await sendEmail({ to: poEmail, subject, text });
    console.log(`[email] Phase 2 submission notification sent to ${poEmail} via ${config.provider}`);
    return { success: true, sentFrom: config.from, provider: config.provider };
  } catch (err) {
    console.error(`[email] Failed to send Phase 2 notification to ${poEmail}:`, err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Sends Phase 2 submission notifications to all PO/admin users.
 * Adds a stagger delay between sends to avoid Azure rate-limiting.
 * @param {object} submissionData
 * @param {string} submissionData.studentName
 * @param {string} submissionData.studentId
 * @param {string} submissionData.organization
 * @param {mongoose.Model} UserModel - The User model to query PO/admin users.
 * @returns {Promise<{sent: number, failed: number, errors: string[]}>}
 */
async function notifyAllPOsOfPhase2Submission(submissionData, UserModel) {
  const { studentName, studentId, organization } = submissionData;
  const STAGGER_DELAY_MS = 12000;

  try {
    const poUsers = await UserModel.find({ role: { $in: ['po', 'admin'] } }).select('email name').lean();
    if (poUsers.length === 0) {
      console.warn('[email] No PO/admin users found to notify about Phase 2 submission');
      return { sent: 0, failed: 0, errors: ['No PO/admin users found'] };
    }

    const results = { sent: 0, failed: 0, errors: [] };
    for (let i = 0; i < poUsers.length; i++) {
      const po = poUsers[i];
      if (i > 0) await module.exports.delay(STAGGER_DELAY_MS);
      const result = await sendPhase2SubmissionNotification({
        poEmail: po.email, poName: po.name, studentName, studentId, organization,
      });
      if (result.success) results.sent++;
      else { results.failed++; results.errors.push(`${po.email}: ${result.error}`); }
    }
    console.log(`[email] Phase 2 submission notifications: ${results.sent} sent, ${results.failed} failed`);
    return results;
  } catch (err) {
    console.error('[email] Error notifying POs of Phase 2 submission:', err.message);
    return { sent: 0, failed: 0, errors: [err.message] };
  }
}

/**
 * Sends a notification email to a student after PO reviews their Phase 2 contract.
 * @param {object} options
 * @param {string} options.studentEmail Student's email address.
 * @param {string} options.studentName Student's name.
 * @param {string} options.studentId Student's ID.
 * @param {string} options.organization Organization name.
 * @param {string} options.status 'Approved' or 'Rejected'.
 * @param {string} options.feedback PO's feedback message.
 * @param {string} options.reviewerName Name of the PO who reviewed.
 * @returns {Promise<{success: boolean, error?: string, sentFrom?: string, provider?: string}>}
 */
async function sendPhase2ReviewNotification({ studentEmail, studentName, studentId, organization, status, feedback, reviewerName }) {
  const config = getEmailConfig();
  if (!config.configured) {
    console.warn('[email] No email service configured — skipping Phase 2 review notification to', studentEmail);
    return { success: false, error: 'Email service not configured' };
  }

  const displayName = studentName || 'Student';
  const emailDate = formatEmailDate(new Date());
  const isApproved = status === 'Approved';
  const reviewerInfo = reviewerName ? ` by ${reviewerName}` : '';

  let subject, text;

  if (isApproved) {
    subject = `Phase 2 Contract Approved - ${organization}`;
    text = `Dear ${displayName} (${studentId}),

Congratulations! Your Phase 2 Internship Contract/Agreement for "${organization}" has been approved${reviewerInfo}.

Your internship application process is now complete. Please follow any further instructions from the Programme Office.${feedback ? `\n\nFeedback from ${reviewerName || 'Programme Officer'}:\n${feedback}` : ''}

If you have any questions, please contact the Programme Office.

Best regards,
HKBU Health and Social Well-Being
${emailDate}`;
  } else {
    subject = `Phase 2 Contract Requires Revision - ${organization}`;
    text = `Dear ${displayName} (${studentId}),

Your Phase 2 Internship Contract/Agreement for "${organization}" requires revision.

Reviewed by: ${reviewerName || 'Programme Officer'}

Feedback:
${feedback || 'Please contact the Programme Office for details.'}

Please review the feedback carefully and resubmit your Phase 2 contract as soon as possible through the Internship System.

If you have any questions, please contact the Programme Office.

Best regards,
HKBU Health and Social Well-Being
${emailDate}`;
  }

  try {
    await sendEmail({ to: studentEmail, subject, text });
    console.log(`[email] Phase 2 review notification (${status}) sent to ${studentEmail} via ${config.provider}`);
    return { success: true, sentFrom: config.from, provider: config.provider };
  } catch (err) {
    console.error(`[email] Failed to send Phase 2 review notification to ${studentEmail}:`, err.message);
    return { success: false, error: err.message };
  }
}

module.exports = { 
  sendEmail, 
  sendEmailViaAzure,
  sendEmailViaSMTP,
  sendEnrollmentEmail,
  sendPhase1SubmissionNotification,
  notifyAllPOsOfSubmission,
  sendPhase1ReviewNotification,
  sendPhase2SubmissionNotification,
  notifyAllPOsOfPhase2Submission,
  sendPhase2ReviewNotification,
  formatEmailDate, 
  getEmailConfig,
  delay,
};
