const express = require('express');
const {
  getStats,
  listUsers,
  grantCredits,
  listCoupons,
  createCoupon,
} = require('../controllers/admin.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { adminMiddleware } = require('../middlewares/admin.middleware');

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

router.get('/stats', getStats);
router.get('/users', listUsers);
router.post('/add-credits', grantCredits);
router.get('/coupons', listCoupons);
router.post('/coupon', createCoupon);

module.exports = router;
