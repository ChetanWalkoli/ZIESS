const express = require('express');
const { agentChat, quickPrompt } = require('../controllers/agent.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { agentLimiter } = require('../middlewares/rateLimit.middleware');

const router = express.Router();

router.use(authMiddleware, agentLimiter);

router.post('/chat', agentChat);
router.post('/quick-prompt', quickPrompt);

module.exports = router;
