const Razorpay = require('razorpay');

let cachedInstance = null;
let cachedKeyId = '';

function isRazorpayConfigured() {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
    process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

function getRazorpayInstance() {
  if (!isRazorpayConfigured()) return null;
  const keyId = process.env.RAZORPAY_KEY_ID.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET.trim();
  if (!cachedInstance || cachedKeyId !== keyId) {
    cachedInstance = new Razorpay({ key_id: keyId, key_secret: keySecret });
    cachedKeyId = keyId;
  }
  return cachedInstance;
}

function getRazorpayMode() {
  if (!isRazorpayConfigured()) return 'sandbox';
  return process.env.RAZORPAY_KEY_ID.trim().startsWith('rzp_test_') ? 'test' : 'live';
}

function logRazorpayStatus() {
  const mode = getRazorpayMode();
  if (mode === 'sandbox') {
    console.warn('razorpay: keys not set, using local test simulator');
  } else {
    console.log(`razorpay ready (${mode} mode)`);
  }
}

module.exports = {
  getRazorpayInstance,
  isRazorpayConfigured,
  getRazorpayMode,
  logRazorpayStatus,
};
