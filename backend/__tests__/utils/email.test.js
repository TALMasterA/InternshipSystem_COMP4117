/**
 * Email utility tests
 */

const { sendEnrollmentEmail, formatEmailDate, getEmailConfig } = require('../../utils/email.js');

// Mock nodemailer
jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test-message-id' }),
  })),
}));

// Mock Azure Communication Services Email
jest.mock('@azure/communication-email', () => ({
  EmailClient: jest.fn().mockImplementation(() => ({
    beginSend: jest.fn().mockResolvedValue({
      pollUntilDone: jest.fn().mockResolvedValue({ status: 'Succeeded' }),
    }),
  })),
}));

const nodemailer = require('nodemailer');
const { EmailClient } = require('@azure/communication-email');

describe('getEmailConfig', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.SMTP_FROM;
    delete process.env.AZURE_COMMUNICATION_CONNECTION_STRING;
    delete process.env.AZURE_EMAIL_SENDER;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('should return configured: false when nothing is set', () => {
    const config = getEmailConfig();
    expect(config.configured).toBe(false);
    expect(config.provider).toBe('none');
  });

  test('should return provider: smtp when SMTP vars are set', () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const config = getEmailConfig();
    expect(config.configured).toBe(true);
    expect(config.provider).toBe('smtp');
    expect(config.host).toBe('smtp.test.com');
    expect(config.user).toBe('user@test.com');
  });

  test('should return provider: azure-communication-services when ACS vars are set', () => {
    process.env.AZURE_COMMUNICATION_CONNECTION_STRING = 'endpoint=https://test.communication.azure.com/;accesskey=abc123';
    process.env.AZURE_EMAIL_SENDER = 'DoNotReply@test.azurecomm.net';

    const config = getEmailConfig();
    expect(config.configured).toBe(true);
    expect(config.provider).toBe('azure-communication-services');
    expect(config.from).toBe('DoNotReply@test.azurecomm.net');
  });

  test('should prefer Azure Communication Services over SMTP when both are configured', () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';
    process.env.AZURE_COMMUNICATION_CONNECTION_STRING = 'endpoint=https://test.communication.azure.com/;accesskey=abc123';
    process.env.AZURE_EMAIL_SENDER = 'DoNotReply@test.azurecomm.net';

    const config = getEmailConfig();
    expect(config.configured).toBe(true);
    expect(config.provider).toBe('azure-communication-services');
  });

  test('should use SMTP_FROM if provided', () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';
    process.env.SMTP_FROM = 'HKBU System <noreply@hkbu.edu.hk>';

    const config = getEmailConfig();
    expect(config.from).toBe('HKBU System <noreply@hkbu.edu.hk>');
  });

  test('should fall back to SMTP_USER for "from" if SMTP_FROM not set', () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const config = getEmailConfig();
    expect(config.from).toBe('user@test.com');
  });

  test('should default port to 587', () => {
    const config = getEmailConfig();
    expect(config.port).toBe(587);
  });

  test('should parse custom port', () => {
    process.env.SMTP_PORT = '465';
    const config = getEmailConfig();
    expect(config.port).toBe(465);
  });
});

describe('formatEmailDate', () => {
  test('should format date as "DD Month YYYY"', () => {
    const date = new Date('2026-03-30T12:00:00Z');
    expect(formatEmailDate(date)).toBe('30 March 2026');
  });

  test('should handle single-digit days', () => {
    const date = new Date('2026-01-05T12:00:00Z');
    expect(formatEmailDate(date)).toBe('5 January 2026');
  });

  test('should handle December correctly', () => {
    const date = new Date('2025-12-25T12:00:00Z');
    expect(formatEmailDate(date)).toBe('25 December 2025');
  });
});

describe('sendEnrollmentEmail', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.SMTP_FROM;
    delete process.env.AZURE_COMMUNICATION_CONNECTION_STRING;
    delete process.env.AZURE_EMAIL_SENDER;
    jest.clearAllMocks();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('should return error if no email service is configured', async () => {
    const result = await sendEnrollmentEmail({
      to: 'student@test.com',
      name: 'Test Student',
      userId: '12345678',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Email service not configured');
  });

  test('should send enrollment email when SMTP is configured', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';
    process.env.SMTP_FROM = 'noreply@test.com';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const result = await sendEnrollmentEmail({
      to: 'student@test.com',
      name: 'Test Student',
      userId: '12345678',
    });

    expect(result.success).toBe(true);
    expect(result.sentFrom).toBe('noreply@test.com');
    expect(result.provider).toBe('smtp');
    expect(nodemailer.createTransport).toHaveBeenCalledWith({
      host: 'smtp.test.com',
      port: 587,
      secure: false,
      auth: { user: 'user@test.com', pass: 'password' },
    });
    expect(mockSendMail).toHaveBeenCalledTimes(1);

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.to).toBe('student@test.com');
    expect(emailCall.from).toBe('noreply@test.com');
    expect(emailCall.subject).toContain('Welcome to the HKBU Internship System');
    expect(emailCall.text).toContain('Dear Test Student (12345678)');
    expect(emailCall.text).toContain('successfully enrolled');
    expect(emailCall.text).toContain('Best regards,');
    expect(emailCall.text).toContain('HKBU Health and Social Well-Being');
  });

  test('should use default name "Student" if name is not provided', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendEnrollmentEmail({
      to: 'student@test.com',
      name: '',
      userId: '87654321',
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.text).toContain('Dear Student (87654321)');
  });

  test('should handle email sending failure gracefully', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockRejectedValue(new Error('SMTP connection failed'));
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const result = await sendEnrollmentEmail({
      to: 'student@test.com',
      name: 'Test Student',
      userId: '12345678',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('SMTP connection failed');
  });

  test('should use secure connection for port 465', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_PORT = '465';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendEnrollmentEmail({
      to: 'student@test.com',
      name: 'Test',
      userId: '12345678',
    });

    expect(nodemailer.createTransport).toHaveBeenCalledWith({
      host: 'smtp.test.com',
      port: 465,
      secure: true,
      auth: { user: 'user@test.com', pass: 'password' },
    });
  });

  test('should include current date in email content', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendEnrollmentEmail({
      to: 'student@test.com',
      name: 'Test',
      userId: '12345678',
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    // Check that the email contains a date format (e.g., "30 March 2026")
    expect(emailCall.text).toMatch(/\d{1,2}\s+\w+\s+\d{4}$/);
  });

  test('should send email using Azure Communication Services when configured', async () => {
    process.env.AZURE_COMMUNICATION_CONNECTION_STRING = 'endpoint=https://test.communication.azure.com/;accesskey=abc123';
    process.env.AZURE_EMAIL_SENDER = 'DoNotReply@test.azurecomm.net';

    const result = await sendEnrollmentEmail({
      to: 'student@test.com',
      name: 'Test Student',
      userId: '12345678',
    });

    expect(result.success).toBe(true);
    expect(result.sentFrom).toBe('DoNotReply@test.azurecomm.net');
    expect(result.provider).toBe('azure-communication-services');
    expect(EmailClient).toHaveBeenCalledTimes(1);
  });

  test('should handle Azure email sending failure gracefully', async () => {
    process.env.AZURE_COMMUNICATION_CONNECTION_STRING = 'endpoint=https://test.communication.azure.com/;accesskey=abc123';
    process.env.AZURE_EMAIL_SENDER = 'DoNotReply@test.azurecomm.net';

    const mockBeginSend = jest.fn().mockRejectedValue(new Error('Azure send failed'));
    EmailClient.mockImplementation(() => ({
      beginSend: mockBeginSend,
    }));

    const result = await sendEnrollmentEmail({
      to: 'student@test.com',
      name: 'Test Student',
      userId: '12345678',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Azure send failed');
  });
});

describe('sendPhase1SubmissionNotification', () => {
  const { sendPhase1SubmissionNotification } = require('../../utils/email.js');
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.SMTP_FROM;
    delete process.env.AZURE_COMMUNICATION_CONNECTION_STRING;
    delete process.env.AZURE_EMAIL_SENDER;
    jest.clearAllMocks();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('should return error if no email service is configured', async () => {
    const result = await sendPhase1SubmissionNotification({
      poEmail: 'po@test.com',
      poName: 'Test PO',
      studentName: 'John Doe',
      studentId: '12345678',
      organization: 'Test Company',
      position: 'Intern',
      isResubmission: false,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Email service not configured');
  });

  test('should send Phase 1 submission notification when SMTP is configured', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';
    process.env.SMTP_FROM = 'noreply@test.com';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const result = await sendPhase1SubmissionNotification({
      poEmail: 'po@test.com',
      poName: 'Test PO',
      studentName: 'John Doe',
      studentId: '12345678',
      organization: 'Test Company',
      position: 'Software Intern',
      isResubmission: false,
    });

    expect(result.success).toBe(true);
    expect(result.provider).toBe('smtp');
    expect(mockSendMail).toHaveBeenCalledTimes(1);

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.to).toBe('po@test.com');
    expect(emailCall.subject).toContain('Phase 1 Internship Form Submission');
    expect(emailCall.subject).toContain('John Doe');
    expect(emailCall.subject).toContain('12345678');
    expect(emailCall.text).toContain('Dear Test PO');
    expect(emailCall.text).toContain('submitted');
    expect(emailCall.text).toContain('Test Company');
    expect(emailCall.text).toContain('Software Intern');
    expect(emailCall.text).toContain('Best regards,');
    expect(emailCall.text).toContain('HKBU Health and Social Well-Being');
  });

  test('should indicate resubmission in email when isResubmission is true', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const result = await sendPhase1SubmissionNotification({
      poEmail: 'po@test.com',
      poName: 'Test PO',
      studentName: 'Jane Smith',
      studentId: '87654321',
      organization: 'Another Company',
      position: 'Data Analyst Intern',
      isResubmission: true,
    });

    expect(result.success).toBe(true);

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.subject).toContain('Resubmission');
    expect(emailCall.text).toContain('resubmitted');
  });

  test('should use default PO name if not provided', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendPhase1SubmissionNotification({
      poEmail: 'po@test.com',
      poName: '',
      studentName: 'Test Student',
      studentId: '11111111',
      organization: 'Test Org',
      position: 'Test Position',
      isResubmission: false,
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.text).toContain('Dear Programme Officer');
  });

  test('should handle email sending failure gracefully', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockRejectedValue(new Error('SMTP connection failed'));
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const result = await sendPhase1SubmissionNotification({
      poEmail: 'po@test.com',
      poName: 'Test PO',
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      position: 'Test Position',
      isResubmission: false,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('SMTP connection failed');
  });

  test('should include current date in email', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendPhase1SubmissionNotification({
      poEmail: 'po@test.com',
      poName: 'Test PO',
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      position: 'Test Position',
      isResubmission: false,
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    // Check that the email contains a date format (e.g., "31 March 2026")
    expect(emailCall.text).toMatch(/\d{1,2}\s+\w+\s+\d{4}$/);
  });
});

describe('notifyAllPOsOfSubmission', () => {
  const emailModule = require('../../utils/email.js');
  const { notifyAllPOsOfSubmission } = emailModule;
  const originalEnv = process.env;

  // Mock User model
  const mockUserModel = {
    find: jest.fn(),
  };

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.AZURE_COMMUNICATION_CONNECTION_STRING;
    delete process.env.AZURE_EMAIL_SENDER;
    jest.clearAllMocks();
    mockUserModel.find.mockReset();
    // Mock delay to resolve instantly in tests
    jest.spyOn(emailModule, 'delay').mockResolvedValue();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('should return error when no PO/admin users found', async () => {
    mockUserModel.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([]),
      }),
    });

    const result = await notifyAllPOsOfSubmission({
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      position: 'Test Position',
      isResubmission: false,
    }, mockUserModel);

    expect(result.sent).toBe(0);
    expect(result.failed).toBe(0);
    expect(result.errors).toContain('No PO/admin users found');
  });

  test('should send notifications to all PO/admin users when SMTP is configured', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    mockUserModel.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          { email: 'po1@test.com', name: 'PO One' },
          { email: 'po2@test.com', name: 'PO Two' },
          { email: 'admin@test.com', name: 'Admin User' },
        ]),
      }),
    });

    const result = await notifyAllPOsOfSubmission({
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      position: 'Test Position',
      isResubmission: false,
    }, mockUserModel);

    expect(result.sent).toBe(3);
    expect(result.failed).toBe(0);
    expect(mockSendMail).toHaveBeenCalledTimes(3);
  });

  test('should handle partial failures when sending to multiple POs', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn()
      .mockResolvedValueOnce({ messageId: 'test-123' })
      .mockRejectedValueOnce(new Error('Failed to send'))
      .mockResolvedValueOnce({ messageId: 'test-456' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    mockUserModel.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          { email: 'po1@test.com', name: 'PO One' },
          { email: 'po2@test.com', name: 'PO Two' },
          { email: 'admin@test.com', name: 'Admin User' },
        ]),
      }),
    });

    const result = await notifyAllPOsOfSubmission({
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      position: 'Test Position',
      isResubmission: false,
    }, mockUserModel);

    expect(result.sent).toBe(2);
    expect(result.failed).toBe(1);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain('po2@test.com');
  });
});

describe('sendPhase1ReviewNotification', () => {
  const { sendPhase1ReviewNotification } = require('../../utils/email.js');
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.SMTP_FROM;
    delete process.env.AZURE_COMMUNICATION_CONNECTION_STRING;
    delete process.env.AZURE_EMAIL_SENDER;
    jest.clearAllMocks();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('should return error if no email service is configured', async () => {
    const result = await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Company',
      status: 'Approved',
      feedback: '',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Email service not configured');
  });

  test('should send approval notification with congratulations message', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const result = await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'John Doe',
      studentId: '12345678',
      organization: 'Test Company',
      status: 'Approved',
      feedback: '',
    });

    expect(result.success).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.to).toBe('student@test.com');
    expect(emailCall.subject).toContain('Approved');
    expect(emailCall.subject).toContain('Test Company');
    expect(emailCall.text).toContain('Dear John Doe (12345678)');
    expect(emailCall.text).toContain('Congratulations');
    expect(emailCall.text).toContain('approved');
    expect(emailCall.text).toContain('Phase 2');
    expect(emailCall.text).toContain('contract');
    expect(emailCall.text).toContain('Best regards,');
    expect(emailCall.text).toContain('HKBU Health and Social Well-Being');
  });

  test('should include feedback in approval email when provided', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'Jane Smith',
      studentId: '87654321',
      organization: 'Another Company',
      status: 'Approved',
      feedback: 'Great application! Please proceed with the contract.',
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.text).toContain('Feedback from');
    expect(emailCall.text).toContain('Great application! Please proceed with the contract.');
  });

  test('should send rejection notification with resubmission instructions', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const result = await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'Bob Wilson',
      studentId: '11112222',
      organization: 'Rejected Corp',
      status: 'Rejected',
      feedback: 'Missing supervisor contact information. Please add and resubmit.',
    });

    expect(result.success).toBe(true);

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.to).toBe('student@test.com');
    expect(emailCall.subject).toContain('Requires Revision');
    expect(emailCall.subject).toContain('Rejected Corp');
    expect(emailCall.text).toContain('Dear Bob Wilson (11112222)');
    expect(emailCall.text).toContain('requires revision');
    expect(emailCall.text).toContain('Reviewed by:');
    expect(emailCall.text).toContain('Missing supervisor contact information');
    expect(emailCall.text).toContain('resubmit');
    expect(emailCall.text).toContain('as soon as possible');
    expect(emailCall.text).toContain('Best regards,');
    expect(emailCall.text).toContain('HKBU Health and Social Well-Being');
  });

  test('should use default feedback message for rejection without feedback', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      status: 'Rejected',
      feedback: '',
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.text).toContain('Please contact the Programme Office for details');
  });

  test('should use default name if studentName is not provided', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: '',
      studentId: '12345678',
      organization: 'Test Org',
      status: 'Approved',
      feedback: '',
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.text).toContain('Dear Student (12345678)');
  });

  test('should handle email sending failure gracefully', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockRejectedValue(new Error('SMTP connection failed'));
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const result = await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      status: 'Approved',
      feedback: '',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('SMTP connection failed');
  });

  test('should include current date in email', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      status: 'Approved',
      feedback: '',
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    // Check that the email contains a date format (e.g., "31 March 2026")
    expect(emailCall.text).toMatch(/\d{1,2}\s+\w+\s+\d{4}$/);
  });

  test('should send via Azure Communication Services when configured', async () => {
    process.env.AZURE_COMMUNICATION_CONNECTION_STRING = 'endpoint=https://test.communication.azure.com/;accesskey=abc123';
    process.env.AZURE_EMAIL_SENDER = 'DoNotReply@test.azurecomm.net';

    // Reset and setup fresh Azure mock
    EmailClient.mockClear();
    EmailClient.mockImplementation(() => ({
      beginSend: jest.fn().mockResolvedValue({
        pollUntilDone: jest.fn().mockResolvedValue({ status: 'Succeeded' }),
      }),
    }));

    const result = await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      status: 'Approved',
      feedback: '',
    });

    expect(result.success).toBe(true);
    expect(result.provider).toBe('azure-communication-services');
    expect(EmailClient).toHaveBeenCalledTimes(1);
  });

  test('should include reviewer name in approval email', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'John Doe',
      studentId: '12345678',
      organization: 'Test Company',
      status: 'Approved',
      feedback: 'Well done!',
      reviewerName: 'Dr. Jane Smith',
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.text).toContain('approved by Dr. Jane Smith');
    expect(emailCall.text).toContain('Feedback from Dr. Jane Smith');
  });

  test('should include reviewer name in rejection email', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'Bob Wilson',
      studentId: '11112222',
      organization: 'Rejected Corp',
      status: 'Rejected',
      feedback: 'Missing information.',
      reviewerName: 'Prof. Wang',
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.text).toContain('Reviewed by: Prof. Wang');
  });

  test('should use default "Programme Officer" when reviewerName is not provided', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    await sendPhase1ReviewNotification({
      studentEmail: 'student@test.com',
      studentName: 'John Doe',
      studentId: '12345678',
      organization: 'Test Company',
      status: 'Rejected',
      feedback: 'Needs revision.',
    });

    const emailCall = mockSendMail.mock.calls[0][0];
    expect(emailCall.text).toContain('Reviewed by: Programme Officer');
  });
});

// ─── Azure Rate-Limit Retry Logic ─────────────────────────────────────────────

describe('sendEmailViaAzure retry logic', () => {
  const emailModule = require('../../utils/email.js');
  const { sendEmailViaAzure } = emailModule;
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.AZURE_COMMUNICATION_CONNECTION_STRING = 'endpoint=https://test.communication.azure.com/;accesskey=abc123';
    process.env.AZURE_EMAIL_SENDER = 'DoNotReply@test.azurecomm.net';
    jest.clearAllMocks();
    // Mock delay to resolve instantly in tests
    jest.spyOn(emailModule, 'delay').mockResolvedValue();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('should succeed on first attempt without retry', async () => {
    EmailClient.mockImplementation(() => ({
      beginSend: jest.fn().mockResolvedValue({
        pollUntilDone: jest.fn().mockResolvedValue({ status: 'Succeeded' }),
      }),
    }));

    await expect(
      sendEmailViaAzure({ to: 'test@test.com', subject: 'Test', text: 'Body' })
    ).resolves.toBeUndefined();
    
    expect(EmailClient).toHaveBeenCalledTimes(1);
  });

  test('should retry and succeed after a throttle error', async () => {
    const mockBeginSend = jest.fn()
      .mockRejectedValueOnce(new Error(' - Please try again after 0 seconds.'))
      .mockResolvedValueOnce({
        pollUntilDone: jest.fn().mockResolvedValue({ status: 'Succeeded' }),
      });

    EmailClient.mockImplementation(() => ({
      beginSend: mockBeginSend,
    }));

    await expect(
      sendEmailViaAzure({ to: 'test@test.com', subject: 'Test', text: 'Body' }, 3)
    ).resolves.toBeUndefined();
    
    expect(mockBeginSend).toHaveBeenCalledTimes(2);
  });

  test('should retry multiple times and eventually succeed', async () => {
    const mockBeginSend = jest.fn()
      .mockRejectedValueOnce(new Error(' - Please try again after 0 seconds.'))
      .mockRejectedValueOnce(new Error(' - Please try again after 1 seconds.'))
      .mockResolvedValueOnce({
        pollUntilDone: jest.fn().mockResolvedValue({ status: 'Succeeded' }),
      });

    EmailClient.mockImplementation(() => ({
      beginSend: mockBeginSend,
    }));

    await expect(
      sendEmailViaAzure({ to: 'test@test.com', subject: 'Test', text: 'Body' }, 3)
    ).resolves.toBeUndefined();
    
    expect(mockBeginSend).toHaveBeenCalledTimes(3);
  });

  test('should throw after exhausting all retries on throttle errors', async () => {
    const mockBeginSend = jest.fn()
      .mockRejectedValue(new Error(' - Please try again after 0 seconds.'));

    EmailClient.mockImplementation(() => ({
      beginSend: mockBeginSend,
    }));

    await expect(
      sendEmailViaAzure({ to: 'test@test.com', subject: 'Test', text: 'Body' }, 2)
    ).rejects.toThrow('try again after');
    
    // 1 initial + 2 retries = 3 total attempts
    expect(mockBeginSend).toHaveBeenCalledTimes(3);
  });

  test('should not retry on non-throttle errors', async () => {
    const mockBeginSend = jest.fn()
      .mockRejectedValue(new Error('Invalid recipient address'));

    EmailClient.mockImplementation(() => ({
      beginSend: mockBeginSend,
    }));

    await expect(
      sendEmailViaAzure({ to: 'bad@test.com', subject: 'Test', text: 'Body' }, 3)
    ).rejects.toThrow('Invalid recipient address');
    
    // Should only attempt once for non-throttle errors
    expect(mockBeginSend).toHaveBeenCalledTimes(1);
  });

  test('should throw if Azure is not configured', async () => {
    delete process.env.AZURE_COMMUNICATION_CONNECTION_STRING;
    delete process.env.AZURE_EMAIL_SENDER;

    await expect(
      sendEmailViaAzure({ to: 'test@test.com', subject: 'Test', text: 'Body' })
    ).rejects.toThrow('Azure Communication Services is not configured');
  });
});

// ─── notifyAllPOsOfSubmission stagger delay ──────────────────────────────────

describe('notifyAllPOsOfSubmission stagger delay', () => {
  const emailModule = require('../../utils/email.js');
  const { notifyAllPOsOfSubmission } = emailModule;
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';
    jest.clearAllMocks();
    // Mock delay to resolve instantly in tests
    jest.spyOn(emailModule, 'delay').mockResolvedValue();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('should send to multiple POs successfully with stagger delay', async () => {
    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const mockUserModel = {
      find: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([
            { email: 'po1@test.com', name: 'PO One' },
            { email: 'po2@test.com', name: 'PO Two' },
            { email: 'po3@test.com', name: 'PO Three' },
          ]),
        }),
      }),
    };

    const result = await notifyAllPOsOfSubmission({
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      position: 'Intern',
      isResubmission: false,
    }, mockUserModel);

    expect(result.sent).toBe(3);
    expect(result.failed).toBe(0);
    expect(mockSendMail).toHaveBeenCalledTimes(3);
  });

  test('should send resubmission notifications to all POs', async () => {
    const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-123' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const mockUserModel = {
      find: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([
            { email: 'po1@test.com', name: 'PO One' },
            { email: 'po2@test.com', name: 'PO Two' },
          ]),
        }),
      }),
    };

    const result = await notifyAllPOsOfSubmission({
      studentName: 'Test Student',
      studentId: '12345678',
      organization: 'Test Org',
      position: 'Intern',
      isResubmission: true,
    }, mockUserModel);

    expect(result.sent).toBe(2);
    expect(result.failed).toBe(0);

    // Verify the resubmission flag was passed (subject should contain 'Resubmission')
    const firstCall = mockSendMail.mock.calls[0][0];
    expect(firstCall.subject).toContain('Resubmission');
    const secondCall = mockSendMail.mock.calls[1][0];
    expect(secondCall.subject).toContain('Resubmission');
  });
});
