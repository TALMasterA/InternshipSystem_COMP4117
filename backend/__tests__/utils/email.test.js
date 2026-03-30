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
    expect(emailCall.text).toContain('HKBU Innovation in Health and Social Well-Being Programme');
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
