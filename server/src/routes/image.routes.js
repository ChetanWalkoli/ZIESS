const express = require('express');
const {
  uploadImage,
  removeBg,
  editImage,
  getHistory,
  deleteImage,
  downloadImage,
} = require('../controllers/image.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');

const router = express.Router();

router.use(authMiddleware);

router.post('/upload', uploadSingle, uploadImage);
router.post('/remove-bg', uploadSingle, removeBg);
router.post('/edit', editImage);
router.get('/history', getHistory);
router.delete('/:id', deleteImage);
router.get('/:id/download', downloadImage);

module.exports = router;
