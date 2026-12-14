const cloudinary = require('cloudinary').v2;

const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
  process.env.CLOUDINARY_API_KEY?.trim() &&
  process.env.CLOUDINARY_API_SECRET?.trim()
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
  });
}

async function verifyCloudinaryConnection() {
  if (!isCloudinaryConfigured) {
    console.warn('cloudinary: env not set, using local uploads');
    return false;
  }
  try {
    const res = await cloudinary.api.ping();
    if (res?.status === 'ok') {
      console.log('cloudinary connected');
      return true;
    }
    console.warn('cloudinary: unexpected ping response', res);
    return false;
  } catch (err) {
    console.error(`cloudinary failed: ${err.message || err.error?.message || 'unknown error'}`);
    return false;
  }
}

module.exports = { cloudinary, isCloudinaryConfigured, verifyCloudinaryConnection };
