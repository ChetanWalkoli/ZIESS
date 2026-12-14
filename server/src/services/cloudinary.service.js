const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { UPLOADS_DIR } = require('../config/localStore');

function getPublicBaseUrl() {
  return (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, '');
}

async function uploadBuffer(buffer, { folder = 'originals', format = 'png', filename } = {}) {
  const safeName = filename || `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${format}`;

  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `zeiss/${folder}`,
          resource_type: 'image',
          format,
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            bytes: result.bytes,
            provider: 'cloudinary',
          });
        }
      );
      stream.end(buffer);
    });
  }

  const targetDir = path.join(UPLOADS_DIR, folder);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  const fullPath = path.join(targetDir, safeName);
  fs.writeFileSync(fullPath, buffer);

  return {
    url: `${getPublicBaseUrl()}/uploads/${folder}/${safeName}`,
    localPath: fullPath,
    bytes: buffer.length,
    provider: 'local',
  };
}

async function fetchUrlAsBuffer(url) {
  if (!url) throw new Error('Image URL is required');

  // Check if it points to our local /uploads directory
  const uploadsMarker = '/uploads/';
  const idx = url.indexOf(uploadsMarker);
  if (idx !== -1 && (url.includes('localhost') || url.includes('127.0.0.1') || url.startsWith('/uploads/'))) {
    const relPath = decodeURIComponent(url.slice(idx + uploadsMarker.length));
    const localFile = path.join(UPLOADS_DIR, relPath);
    if (fs.existsSync(localFile)) {
      return fs.readFileSync(localFile);
    }
  }

  if (url.startsWith('data:image/')) {
    const base64 = url.split(',')[1];
    return Buffer.from(base64, 'base64');
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch image from URL (${response.status})`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

module.exports = { uploadBuffer, fetchUrlAsBuffer, getPublicBaseUrl };
