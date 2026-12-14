const express = require('express');
const {
  getPacks,
  checkCoupon,
  createPaymentOrder,
  verifyPaymentOrder,
  getPaymentHistory,
} = require('../controllers/payment.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/packs', getPacks);
router.post('/validate-coupon', authMiddleware, checkCoupon);
router.post('/create-order', authMiddleware, createPaymentOrder);
router.post('/verify', authMiddleware, verifyPaymentOrder);
router.get('/history', authMiddleware, getPaymentHistory);

module.exports = router;
