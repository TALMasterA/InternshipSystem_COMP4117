/**
 * Test script for Azure Communication Services Email
 * 
 * Usage:
 *   1. Update your backend/.env file with real Azure Communication Services credentials
 *   2. Run: node test-email.js your-email@example.com
 * 
 * This will send a test enrollment email to verify the configuration.
 */

require('dotenv').config();
const { sendEnrollmentEmail, getEmailConfig } = require('./utils/email.js');

async function testEmail() {
  const testRecipient = process.argv[2];
  
  if (!testRecipient) {
    console.log('Usage: node test-email.js <recipient-email>');
    console.log('Example: node test-email.js student@example.com');
    process.exit(1);
  }

  console.log('=== Email Configuration Test ===\n');
  
  // Check current configuration
  const config = getEmailConfig();
  console.log('Current email configuration:');
  console.log(JSON.stringify(config, null, 2));
  console.log('');

  if (!config.configured) {
    console.error('❌ Email is NOT configured!');
    console.log('\nTo configure Azure Communication Services:');
    console.log('1. Go to Azure Portal: https://portal.azure.com');
    console.log('2. Create a "Communication Services" resource');
    console.log('3. Go to "Email" > "Domains" > Add an Azure managed domain');
    console.log('4. Copy the connection string from "Keys" section');
    console.log('5. Update backend/.env with:');
    console.log('   AZURE_COMMUNICATION_CONNECTION_STRING=endpoint=https://<your-resource>.communication.azure.com/;accesskey=<your-key>');
    console.log('   AZURE_EMAIL_SENDER=DoNotReply@<your-domain>.azurecomm.net');
    process.exit(1);
  }

  console.log(`✅ Email configured via: ${config.provider}`);
  console.log(`   Sender: ${config.from}`);
  console.log('');

  // Send test email
  console.log(`Sending test enrollment email to: ${testRecipient}`);
  console.log('Please wait...\n');

  try {
    const result = await sendEnrollmentEmail({
      to: testRecipient,
      name: 'Test User',
      userId: '12345678',
    });

    if (result.success) {
      console.log('✅ SUCCESS! Email sent successfully!');
      console.log(`   From: ${result.sentFrom}`);
      console.log(`   Provider: ${result.provider}`);
      console.log(`   To: ${testRecipient}`);
      console.log('\nCheck your inbox (and spam folder) for the test email.');
    } else {
      console.error('❌ FAILED to send email:');
      console.error(`   Error: ${result.error}`);
    }
  } catch (err) {
    console.error('❌ ERROR:', err.message);
  }
}

testEmail();
