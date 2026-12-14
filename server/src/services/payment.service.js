const crypto = require('crypto');
const {
  getRazorpayInstance,
  isRazorpayConfigured,
  getRazorpayMode,
} = require('../config/razorpay');
const { CREDIT_PACKS } = require('../utils/constants');
const { store } = require('../config/localStore');
const { addCredits } = require('./credit.service');

async function validateCoupon(code) {
  if (!code) return null;
  const coupon = await store.findCouponByCode(code);
  if (!coupon) throw Object.assign(new Error('Invalid coupon code.'), { statusCode: 400 });
  if (new Date(coupon.expiry) < new Date()) {
    throw Object.assign(new Error('This coupon has expired.'), { statusCode: 400 });
  }
  if (coupon.usedCount >= coupon.maxUse) {
    throw Object.assign(new Error('Coupon usage limit reached.'), { statusCode: 400 });
  }
  return coupon;
}

async function createOrder({ userId, packId, couponCode }) {
  const pack = CREDIT_PACKS.find((p) => p.id === packId) || CREDIT_PACKS[1];
  let amountPaise = pack.amountPaise;
  let appliedCoupon = null;

  if (couponCode) {
    appliedCoupon = await validateCoupon(couponCode);
    const discount = Math.round((amountPaise * appliedCoupon.discountPercent) / 100);
    amountPaise = Math.max(100, amountPaise - discount);
  }

  const razorpay = getRazorpayInstance();
  const mode = getRazorpayMode();
  let orderId;

  if (razorpay && isRazorpayConfigured()) {
    try {
      const order = await razorpay.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: `zs_${Date.now().toString().slice(-10)}`,
        notes: {
          userId: String(userId),
          packId: pack.id,
          credits: String(pack.credits),
        },
      });
      orderId = order.id;
    } catch (err) {
      const detail = err?.error?.description || err?.message || 'Razorpay order creation failed';
      throw Object.assign(new Error(`Razorpay error: ${detail}`), { statusCode: 502 });
    }
  } else {
    orderId = `order_dev_${crypto.randomBytes(6).toString('hex')}`;
  }

  const transaction = await store.createTransaction({
    userId,
    razorpayOrderId: orderId,
    packId: pack.id,
    amount: amountPaise,
    creditsAdded: pack.credits,
    status: 'created',
    couponUsed: appliedCoupon ? appliedCoupon.code : '',
  });

  return {
    orderId,
    amount: amountPaise,
    currency: 'INR',
    keyId: isRazorpayConfigured() ? process.env.RAZORPAY_KEY_ID.trim() : 'rzp_test_local_sim',
    mode, // 'test' | 'live' | 'sandbox'
    pack,
    discountPercent: appliedCoupon ? appliedCoupon.discountPercent : 0,
    transactionId: transaction._id,
  };
}

function timingSafeHexEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

async function verifyPayment({ userId, orderId, paymentId, signature }) {
  if (!orderId) {
    throw Object.assign(new Error('order_id is required.'), { statusCode: 400 });
  }

  const tx = await store.findTransactionByOrderId(orderId);
  if (!tx) {
    throw Object.assign(new Error('Order not found.'), { statusCode: 404 });
  }
  if (String(tx.userId) !== String(userId)) {
    throw Object.assign(new Error('Unauthorized order verification.'), { statusCode: 403 });
  }
  if (tx.status === 'paid') {
    const user = await store.findUserById(userId);
    return { alreadyPaid: true, verified: true, transaction: tx, credits: user?.credits || 0 };
  }

  const isDevOrder = orderId.startsWith('order_dev_');
  if (!isDevOrder) {
    if (!isRazorpayConfigured()) {
      throw Object.assign(new Error('Razorpay credentials missing on server.'), { statusCode: 500 });
    }
    if (!paymentId || !signature) {
      throw Object.assign(new Error('Missing Razorpay payment_id or signature.'), { statusCode: 400 });
    }
    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET.trim())
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    if (!timingSafeHexEqual(expected, signature)) {
      await store.updateTransaction(tx._id, { status: 'failed' });
      throw Object.assign(new Error('Payment signature verification failed.'), { statusCode: 400 });
    }
  }

  const updatedTx = await store.updateTransaction(tx._id, {
    status: 'paid',
    razorpayPaymentId: paymentId || `pay_dev_${crypto.randomBytes(6).toString('hex')}`,
  });

  if (tx.couponUsed) {
    await store.incrementCouponUse(tx.couponUsed);
  }

  const newPlan = tx.packId === 'agency' ? 'team' : 'pro';
  const updatedUser = await addCredits(userId, tx.creditsAdded, newPlan);

  return {
    verified: true,
    transaction: updatedTx,
    creditsAdded: tx.creditsAdded,
    credits: updatedUser.credits,
    plan: updatedUser.plan,
  };
}

module.exports = { validateCoupon, createOrder, verifyPayment };
