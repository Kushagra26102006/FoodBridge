const { Resend } = require('resend');

const resendApiKey = process.env.RESEND_API_KEY;
if (!resendApiKey) {
  throw new Error('RESEND_API_KEY is not set');
}

const resend = new Resend(resendApiKey);

module.exports = resend;
