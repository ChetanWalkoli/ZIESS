const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { UPLOADS_DIR } = require('../config/localStore');

function getPublicBaseUrl() {
  return (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, '');
}

/**
 * Inject Cloudinary transformation segment into a Cloudinary secure_url.
 */
function withCloudinaryTransform(url, transform) {
  if (!url || !url.includes('/image/upload/')) return url;
  return url.replace('/image/upload/', `/image/upload/${transform}/`);
}

function buildPreviewUrl(url) {
  return withCloudinaryTransform(url, 'w_800,q_auto:good,f_auto');
}

function buildDownloadUrl(url, format = 'png') {
  const fmt = String(format || 'png').toLowerCase();
  if (fmt === 'jpg' || fmt === 'jpeg') {
    return withCloudinaryTransform(url, 'f_jpg,q_auto:best,b_rgb:FFFFFF');
  }
  if (fmt === 'webp') {
    return withCloudinaryTransform(url, 'f_webp,q_auto:best');
  }
  return withCloudinaryTransform(url, 'f_png,q_auto:best,fl_preserve_transparency');
}

async function uploadBuffer(buffer, { folder = 'originals', format = 'png', filename, preserveTransparency = false } = {}) {
  const safeName = filename || `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${format}`;

  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const uploadOptions = {
        folder: `zeiss/${folder}`,
        resource_type: 'image',
        quality: 'auto:best',
      };
      if (preserveTransparency || format === 'png') {
        uploadOptions.format = 'png';
      } else {
        uploadOptions.fetch_format = 'auto';
      }

      const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
        if (error) return reject(error);
        const fullUrl = result.secure_url;
        resolve({
          url: fullUrl,
          previewUrl: buildPreviewUrl(fullUrl),
          downloadUrl: buildDownloadUrl(fullUrl, format),
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          bytes: result.bytes,
          provider: 'cloudinary',
        });
      });
      stream.end(buffer);
    });
  }

  const targetDir = path.join(UPLOADS_DIR, folder);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  const fullPath = path.join(targetDir, safeName);
  fs.writeFileSync(fullPath, buffer);
  const localUrl = `${getPublicBaseUrl()}/uploads/${folder}/${safeName}`;

  return {
    url: localUrl,
    previewUrl: localUrl,
    downloadUrl: localUrl,
    localPath: fullPath,
    bytes: buffer.length,
    provider: 'local',
  };
}

async function fetchUrlAsBuffer(url) {
  if (!url) throw new Error('Image URL is required');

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

module.exports = {
  uploadBuffer,
  fetchUrlAsBuffer,
  getPublicBaseUrl,
  buildPreviewUrl,
  buildDownloadUrl,
};
