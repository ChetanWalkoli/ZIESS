const express = require('express');
const {
  googleAuth,
  register,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  logout,
  createApiKey,
  listApiKeys,
} = require('../controllers/auth.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { authLimiter } = require('../middlewares/rateLimit.middleware');

const router = express.Router();

router.post('/google', googleAuth);
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', authMiddleware, getMe);
router.post('/logout', authMiddleware, logout);
router.get('/api-keys', authMiddleware, listApiKeys);
router.post('/api-keys', authMiddleware, createApiKey);

module.exports = router;
