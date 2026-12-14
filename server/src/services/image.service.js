const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const archiver = require('archiver');
const { RESIZE_PRESETS } = require('../utils/constants');
const { UPLOADS_DIR } = require('../config/localStore');
const { fetchUrlAsBuffer, getPublicBaseUrl } = require('./cloudinary.service');

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Local smart border-matte background removal using Sharp raw pixels.
 * Samples the 4 corners to estimate dominant backdrop color and feathers edge alpha.
 */
async function removeBackgroundLocal(buffer) {
  const img = sharp(buffer).ensureAlpha();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const out = Buffer.from(data);

  // Sample 4 corner patches (8x8) to estimate background RGB
  const sampleCoords = [
    [2, 2],
    [Math.max(2, width - 6), 2],
    [2, Math.max(2, height - 6)],
    [Math.max(2, width - 6), Math.max(2, height - 6)],
  ];
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  for (const [sx, sy] of sampleCoords) {
    for (let dy = 0; dy < 4 && sy + dy < height; dy++) {
      for (let dx = 0; dx < 4 && sx + dx < width; dx++) {
        const idx = ((sy + dy) * width + (sx + dx)) * channels;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        count++;
      }
    }
  }
  const bgR = rSum / count;
  const bgG = gSum / count;
  const bgB = bSum / count;

  // Thresholds tuned to preserve center subject while stripping uniform/near-uniform backdrops
  const hardCut = 34;
  const softFeather = 68;
  const cx = width / 2;
  const cy = height / 2;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * channels;
      const dr = data[idx] - bgR;
      const dg = data[idx + 1] - bgG;
      const db = data[idx + 2] - bgB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);

      // Normalized radial distance from center — be gentler near center subject
      const nx = (x - cx) / (width * 0.5);
      const ny = (y - cy) / (height * 0.5);
      const radial = Math.sqrt(nx * nx + ny * ny);
      const effectiveHard = radial < 0.45 ? hardCut * 0.55 : hardCut;
      const effectiveSoft = radial < 0.45 ? softFeather * 0.65 : softFeather;

      if (dist < effectiveHard) {
        out[idx + 3] = 0;
      } else if (dist < effectiveSoft) {
        const alphaScale = (dist - effectiveHard) / (effectiveSoft - effectiveHard);
        out[idx + 3] = Math.round(data[idx + 3] * alphaScale);
      }
    }
  }

  return sharp(out, { raw: { width, height, channels } }).png().toBuffer();
}

async function changeBackground(buffer, bgSpec = '#FFFFFF') {
  const meta = await sharp(buffer).metadata();
  const width = meta.width || 1000;
  const height = meta.height || 1000;

  let bgSvg = '';
  const spec = String(bgSpec || '#FFFFFF').toLowerCase();

  if (spec === 'white' || spec === '#ffffff' || spec === '#fff') {
    bgSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#FFFFFF"/></svg>`;
  } else if (spec === 'passport-blue' || spec === 'blue') {
    bgSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#2B6CB0"/></svg>`;
  } else if (spec === 'studio' || spec === 'studio-gray') {
    bgSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="g" cx="50%" cy="42%" r="65%"><stop offset="0%" stop-color="#F8FAFC"/><stop offset="100%" stop-color="#CBD5E1"/></radialGradient></defs>
      <rect width="100%" height="100%" fill="url(#g)"/>
    </svg>`;
  } else if (spec === 'dark-studio' || spec === 'linkedin') {
    bgSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="g" cx="50%" cy="38%" r="70%"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/></radialGradient></defs>
      <rect width="100%" height="100%" fill="url(#g)"/>
    </svg>`;
  } else if (spec === 'festival' || spec === 'diwali') {
    bgSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="fest" cx="50%" cy="40%" r="70%">
          <stop offset="0%" stop-color="#7C2D12"/>
          <stop offset="55%" stop-color="#451A03"/>
          <stop offset="100%" stop-color="#1C0A00"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#fest)"/>
      <circle cx="${Math.round(width * 0.15)}" cy="${Math.round(height * 0.16)}" r="${Math.round(width * 0.08)}" fill="#F59E0B" opacity="0.18"/>
      <circle cx="${Math.round(width * 0.86)}" cy="${Math.round(height * 0.22)}" r="${Math.round(width * 0.06)}" fill="#FBBF24" opacity="0.22"/>
      <rect x="${Math.round(width * 0.03)}" y="${Math.round(height * 0.03)}" width="${Math.round(width * 0.94)}" height="${Math.round(height * 0.94)}" fill="none" stroke="#F59E0B" stroke-opacity="0.45" stroke-width="3" rx="16"/>
    </svg>`;
  } else if (/^#[0-9a-f]{3,8}$/i.test(spec)) {
    bgSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="${spec}"/></svg>`;
  } else {
    bgSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#FFFFFF"/></svg>`;
  }

  return sharp(Buffer.from(bgSvg))
    .composite([{ input: buffer, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function addContactShadow(buffer, bgColor = '#FFFFFF') {
  const meta = await sharp(buffer).metadata();
  const width = meta.width || 1000;
  const height = meta.height || 1000;
  const insetW = Math.round(width * 0.82);
  const insetH = Math.round(height * 0.82);

  const subject = await sharp(buffer)
    .resize(insetW, insetH, { fit: 'inside', withoutEnlargement: false })
    .png()
    .toBuffer();

  const shadowSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="sh" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#000000" stop-opacity="0.26"/>
        <stop offset="65%" stop-color="#000000" stop-opacity="0.09"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="${bgColor}"/>
    <ellipse cx="${Math.round(width / 2)}" cy="${Math.round(height * 0.88)}" rx="${Math.round(width * 0.34)}" ry="${Math.round(height * 0.055)}" fill="url(#sh)"/>
  </svg>`;

  return sharp(Buffer.from(shadowSvg))
    .composite([{ input: subject, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function resizeImage(buffer, presetOrDims, options = {}) {
  let width = 1000;
  let height = 1000;

  if (typeof presetOrDims === 'string' && RESIZE_PRESETS[presetOrDims.toLowerCase()]) {
    ({ width, height } = RESIZE_PRESETS[presetOrDims.toLowerCase()]);
  } else if (typeof presetOrDims === 'object' && presetOrDims) {
    width = Number(presetOrDims.width) || 1000;
    height = Number(presetOrDims.height) || 1000;
  }

  const fit = options.fit || (presetOrDims === 'passport' ? 'cover' : 'contain');
  const background = options.background || { r: 255, g: 255, b: 255, alpha: 1 };

  return sharp(buffer)
    .resize(width, height, { fit, position: 'attention', background })
    .png()
    .toBuffer();
}

async function upscaleImageLocal(buffer, factor = 2) {
  const meta = await sharp(buffer).metadata();
  const safeFactor = Math.min(Number(factor) || 2, 2);
  const targetW = Math.min(Math.round((meta.width || 800) * safeFactor), 2400);
  const targetH = Math.min(Math.round((meta.height || 800) * safeFactor), 2400);

  return sharp(buffer)
    .resize(targetW, targetH, { kernel: sharp.kernel.lanczos3 })
    .sharpen({ sigma: 1.1 })
    .png()
    .toBuffer();
}

async function applyFilter(buffer, filterName = 'studio') {
  const f = String(filterName || 'studio').toLowerCase();
  let pipeline = sharp(buffer);

  switch (f) {
    case 'bw':
    case 'monochrome':
      pipeline = pipeline.grayscale().normalise();
      break;
    case 'vivid':
    case 'thumbnail':
      pipeline = pipeline.modulate({ brightness: 1.05, saturation: 1.28 }).sharpen({ sigma: 1.0 });
      break;
    case 'warm':
    case 'festival':
      pipeline = pipeline.modulate({ brightness: 1.04, saturation: 1.18 }).tint({ r: 255, g: 244, b: 228 });
      break;
    case 'crisp':
    case 'ecommerce':
      pipeline = pipeline.modulate({ brightness: 1.06, saturation: 1.08 }).sharpen({ sigma: 1.2 });
      break;
    case 'linkedin':
    case 'portrait':
      pipeline = pipeline.modulate({ brightness: 1.03, saturation: 1.05 }).sharpen({ sigma: 0.8 });
      break;
    case 'studio':
    default:
      pipeline = pipeline.modulate({ brightness: 1.04, saturation: 1.1 }).sharpen({ sigma: 0.9 });
      break;
  }

  return pipeline.png().toBuffer();
}

async function addTextOverlay(buffer, { text = 'ZEISS STUDIO', subtitle = '', badge = '', color = '#FFFFFF', position = 'bottom' } = {}) {
  const meta = await sharp(buffer).metadata();
  const width = meta.width || 1000;
  const height = meta.height || 1000;
  const titleSize = Math.max(28, Math.round(width * 0.056));
  const subSize = Math.max(16, Math.round(width * 0.026));
  const yBase = position === 'top' ? Math.round(height * 0.14) : Math.round(height * 0.87);

  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.72"/>
      </linearGradient>
    </defs>
    ${position === 'bottom' ? `<rect x="0" y="${Math.round(height * 0.68)}" width="${width}" height="${Math.round(height * 0.32)}" fill="url(#fade)"/>` : ''}
    ${
      badge
        ? `<rect x="${Math.round(width * 0.05)}" y="${Math.round(height * 0.05)}" width="${Math.max(140, badge.length * 14)}" height="40" rx="8" fill="#0066CC"/>
           <text x="${Math.round(width * 0.05) + 18}" y="${Math.round(height * 0.05) + 26}" fill="#FFFFFF" font-family="sans-serif" font-size="18" font-weight="600">${escapeXml(badge)}</text>`
        : ''
    }
    <text x="${Math.round(width / 2)}" y="${yBase}" text-anchor="middle" fill="${color}" font-family="sans-serif" font-size="${titleSize}" font-weight="700">${escapeXml(text)}</text>
    ${
      subtitle
        ? `<text x="${Math.round(width / 2)}" y="${yBase + Math.round(subSize * 1.5)}" text-anchor="middle" fill="#E2E8F0" font-family="sans-serif" font-size="${subSize}" font-weight="500">${escapeXml(subtitle)}</text>`
        : ''
    }
  </svg>`;

  return sharp(buffer)
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .png()
    .toBuffer();
}

async function addWatermark(buffer, label = 'ZEISS STUDIO') {
  const meta = await sharp(buffer).metadata();
  const width = meta.width || 1000;
  const height = meta.height || 1000;
  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <text x="${width - 24}" y="${height - 20}" text-anchor="end" fill="#FFFFFF" fill-opacity="0.55" font-family="monospace" font-size="18" font-weight="600">${escapeXml(label)}</text>
  </svg>`;
  return sharp(buffer)
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .png()
    .toBuffer();
}

/**
 * Create an 8-photo (4x2) 4x6-inch @ 300 DPI (1800x1200) passport print sheet.
 */
async function createPassportPrintSheet(passportBuffer) {
  const photoW = 413;
  const photoH = 531;
  const sheetW = 1800;
  const sheetH = 1200;
  const gapX = 28;
  const gapY = 36;
  const startX = Math.round((sheetW - (4 * photoW + 3 * gapX)) / 2);
  const startY = Math.round((sheetH - (2 * photoH + gapY)) / 2);

  const single = await sharp(passportBuffer)
    .resize(photoW, photoH, { fit: 'cover', position: 'attention' })
    .extend({ top: 1, bottom: 1, left: 1, right: 1, background: { r: 210, g: 214, b: 220, alpha: 1 } })
    .png()
    .toBuffer();

  const composites = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      composites.push({
        input: single,
        left: startX + col * (photoW + gapX),
        top: startY + row * (photoH + gapY),
      });
    }
  }

  return sharp({
    create: {
      width: sheetW,
      height: sheetH,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    },
  })
    .composite(composites)
    .png()
    .toBuffer();
}

async function convertFormat(buffer, format = 'png', quality = 92) {
  const fmt = String(format || 'png').toLowerCase();
  if (fmt === 'jpg' || fmt === 'jpeg') {
    return sharp(buffer).flatten({ background: '#FFFFFF' }).jpeg({ quality: Number(quality) || 92 }).toBuffer();
  }
  if (fmt === 'webp') {
    return sharp(buffer).webp({ quality: Number(quality) || 90 }).toBuffer();
  }
  return sharp(buffer).png().toBuffer();
}

async function inspectImageStats(buffer) {
  const meta = await sharp(buffer).metadata();
  const stats = await sharp(buffer).stats();
  const meanBrightness = stats.channels.slice(0, 3).reduce((acc, c) => acc + c.mean, 0) / 3;
  return {
    width: meta.width || 0,
    height: meta.height || 0,
    format: meta.format || 'png',
    hasAlpha: Boolean(meta.hasAlpha),
    meanBrightness: Math.round(meanBrightness),
    isOpaque: Boolean(stats.isOpaque),
  };
}

async function createZipFromItems(items, batchId) {
  const zipsDir = path.join(UPLOADS_DIR, 'zips');
  if (!fs.existsSync(zipsDir)) {
    fs.mkdirSync(zipsDir, { recursive: true });
  }
  const zipFilename = `zeiss-batch-${batchId}.zip`;
  const zipPath = path.join(zipsDir, zipFilename);

  return new Promise(async (resolve, reject) => {
    const output = fs.createWriteStream(zipPath);
    const archive = archiver('zip', { zlib: { level: 6 } });

    output.on('close', () => {
      resolve({
        zipPath,
        zipUrl: `${getPublicBaseUrl()}/uploads/zips/${zipFilename}`,
        bytes: archive.pointer(),
      });
    });
    archive.on('error', reject);
    archive.pipe(output);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.status !== 'done' || !item.processedUrl) continue;
      try {
        const buf = await fetchUrlAsBuffer(item.processedUrl);
        const base = (item.filename || `image-${i + 1}`).replace(/\.[^.]+$/, '');
        archive.append(buf, { name: `${base}-zeiss.png` });
      } catch (err) {
        console.warn(`[ZIP] Skipping failed item ${item.filename}:`, err.message);
      }
    }

    archive.finalize();
  });
}

module.exports = {
  removeBackgroundLocal,
  changeBackground,
  addContactShadow,
  resizeImage,
  upscaleImageLocal,
  applyFilter,
  addTextOverlay,
  addWatermark,
  createPassportPrintSheet,
  convertFormat,
  inspectImageStats,
  createZipFromItems,
};
