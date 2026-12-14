const express = require('express');
const {
  uploadBatchImages,
  getBatchStatus,
  listBatches,
  downloadBatchZip,
} = require('../controllers/batch.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { uploadBatch } = require('../middlewares/upload.middleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/', listBatches);
router.post('/upload', uploadBatch, uploadBatchImages);
router.get('/:id/status', getBatchStatus);
router.get('/:id/download', downloadBatchZip);

module.exports = router;
