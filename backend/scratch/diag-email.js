const path = require('path');
const { loadEnv } = require('../src/utils/loadEnv');
loadEnv(path.join(__dirname, '..', '.env'));

const { sendEmailToAdmin } = require('../src/utils/emailService');

async function testAdminEmail() {
  console.log('--- Email Diagnostic Test ---');
  console.log('USER:', process.env.EMAIL_USER);
  console.log('PASS:', process.env.EMAIL_PASSWORD ? '********' : 'MISSING');
  
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    console.error('Error: Credentials missing in .env');
    return;
  }

  const result = await sendEmailToAdmin(
    'dhanshreeharkud@gmail.com',
    'Diagnostic Test Message',
    '<h3>This is a diagnostic test.</h3><p>If you see this, your email system is working!</p>'
  );

  if (result) {
    console.log('✅ SUCCESS: Diagnostic email sent to dhanshreeharkud@gmail.com');
  } else {
    console.error('❌ FAILED: Check backend console for detailed SMTP errors.');
  }
}

testAdminEmail();
