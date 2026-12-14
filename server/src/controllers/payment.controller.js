const { CREDIT_PACKS } = require('../utils/constants');
const { store } = require('../config/localStore');
const { validateCoupon, createOrder, verifyPayment } = require('../services/payment.service');
const { sendPaymentReceipt } = require('../services/email.service');

async function getPacks(req, res) {
  res.json({ packs: CREDIT_PACKS });
}

async function checkCoupon(req, res, next) {
  try {
    const coupon = await validateCoupon(req.body?.code);
    res.json({
      valid: true,
      code: coupon.code,
      discountPercent: coupon.discountPercent,
    });
  } catch (err) {
    next(err);
  }
}

async function createPaymentOrder(req, res, next) {
  try {
    const { packId, couponCode } = req.body || {};
    const order = await createOrder({
      userId: req.user._id,
      packId,
      couponCode,
    });
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
}

async function verifyPaymentOrder(req, res, next) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      order_id,
      payment_id,
      signature,
      orderId,
      paymentId,
    } = req.body || {};
    const result = await verifyPayment({
      userId: req.user._id,
      orderId: razorpay_order_id || order_id || orderId,
      paymentId: razorpay_payment_id || payment_id || paymentId,
      signature: razorpay_signature || signature,
    });
    if (result.verified) {
      await sendPaymentReceipt(req.user, result.transaction);
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function getPaymentHistory(req, res, next) {
  try {
    const transactions = await store.listTransactionsByUser(req.user._id);
    res.json({ transactions });
  } catch (err) {
    next(err);
  }
}

module.exports = { getPacks, checkCoupon, createPaymentOrder, verifyPaymentOrder, getPaymentHistory };
