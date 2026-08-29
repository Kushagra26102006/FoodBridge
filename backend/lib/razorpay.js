const Razorpay = require('razorpay');

const key_id = process.env.RAZORPAY_KEY_ID || 'rzp_test_TVKXaccbF6UWl4';
const key_secret = process.env.RAZORPAY_KEY_SECRET || 'znM7bMb205EyyMP7bNS8j9PI';

const razorpay = new Razorpay({
  key_id,
  key_secret
});

module.exports = razorpay;
