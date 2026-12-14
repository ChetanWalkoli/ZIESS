const express = require('express');
const { apiKeyMiddleware } = require('../middlewares/auth.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');
const { removeBg } = require('../controllers/image.controller');
const { agentChat } = require('../controllers/agent.controller');

const router = express.Router();

router.use(apiKeyMiddleware);

router.post('/remove-bg', uploadSingle, removeBg);
router.post('/agent', agentChat);

module.exports = router;
