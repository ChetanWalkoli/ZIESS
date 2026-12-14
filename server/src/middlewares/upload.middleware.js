const multer = require('multer');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (file.mimetype && file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (PNG, JPG, WEBP) are supported.'), false);
  }
};

const uploadSingle = multer({
  storage,
  fileFilter,
  limits: { fileSize: 15 * 1024 * 1024 },
}).single('image');

const uploadBatch = multer({
  storage,
  fileFilter,
  limits: { fileSize: 15 * 1024 * 1024, files: 25 },
}).array('images', 25);

module.exports = { uploadSingle, uploadBatch };
