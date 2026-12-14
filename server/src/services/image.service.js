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

const QUALITY_MAX_DIM = {
  fast: 800,
  balanced: 1500,
  high: 2000,
};

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB

/**
 * Prepare input photo for AI models without destroying resolution:
 * - Never downscales to 300px/512px
 * - Caps at quality preset (800 / 1500 / 2000px), preserving original if smaller
 * - Converts WEBP to PNG before sending to AI
 * - Compresses >10MB files gently at quality 90
 */
async function prepareImageForAI(buffer, qualityMode = 'balanced') {
  const mode = QUALITY_MAX_DIM[qualityMode] ? qualityMode : 'balanced';
  const maxDim = QUALITY_MAX_DIM[mode];

  const meta = await sharp(buffer).metadata();
  const origWidth = meta.width || 1000;
  const origHeight = meta.height || 1000;

  let pipeline = sharp(buffer).rotate(); // honor EXIF orientation
  if (origWidth > maxDim || origHeight > maxDim) {
    pipeline = pipeline.resize(maxDim, maxDim, {
      fit: 'inside',
      withoutEnlargement: true,
      kernel: sharp.kernel.lanczos3,
    });
  }

  let preparedBuffer = await pipeline.png({ compressionLevel: 6 }).toBuffer();

  // If > 10MB, gently encode at JPEG quality 90 to satisfy model payload limits
  if (preparedBuffer.length > MAX_UPLOAD_BYTES) {
    preparedBuffer = await sharp(preparedBuffer).jpeg({ quality: 90 }).toBuffer();
  }

  const preparedMeta = await sharp(preparedBuffer).metadata();
  const stats = await sharp(preparedBuffer).stats();
  const meanBrightness = Math.round(
    stats.channels.slice(0, 3).reduce((acc, c) => acc + c.mean, 0) / 3
  );

  return {
    buffer: preparedBuffer,
    origWidth,
    origHeight,
    width: preparedMeta.width || origWidth,
    height: preparedMeta.height || origHeight,
    meanBrightness,
    isLowLight: meanBrightness < 55,
    qualityMode: mode,
  };
}

/**
 * Photoroom-grade Sharp.js alpha matte refinement:
 * - Upscales low-res AI alpha mask to match full-res sharp source RGB pixels
 * - 1px morphological close to remove interior holes
 * - 1px soft alpha feather (preserves 0-255 soft alpha for hair/fur, NO >127 threshold)
 * - White/grey fringe color decontamination on semi-transparent edges
 * - Optional subtle natural contact shadow for product shots
 */
async function refineAlphaMatte(cutoutBuffer, fullResSourceBuffer, { keepNaturalShadow = false } = {}) {
  const start = Date.now();
  const srcRaw = await sharp(fullResSourceBuffer)
    .rotate()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = srcRaw.info;

  // Align cutout mask to exact source resolution using Lanczos3 (keeps hair soft & sharp)
  const maskRaw = await sharp(cutoutBuffer)
    .ensureAlpha()
    .resize(width, height, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixelCount = width * height;
  const alpha = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    alpha[i] = maskRaw.data[i * 4 + 3];
  }

  // Step A: 1px Morphological Close (fill isolated 1px interior holes without eroding hair)
  const closed = new Uint8Array(alpha);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (alpha[idx] >= 180) continue;
      let solidNeighbors = 0;
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const na = alpha[(y + dy) * width + (x + dx)];
          if (na > 205) solidNeighbors++;
          sum += na;
        }
      }
      if (solidNeighbors >= 6) {
        closed[idx] = Math.min(255, Math.round(sum / 8));
      }
    }
  }

  // Step B: 1px Soft Feather along transition edges (keeps 0-255 soft alpha, no hard cut)
  const feathered = new Uint8Array(closed);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const a = closed[idx];
      if (a <= 4 || a >= 251) continue;
      // 3x3 Gaussian weights: center 4, cardinal 2, diagonal 1 (sum = 16)
      const g =
        closed[idx] * 4 +
        closed[idx - 1] * 2 +
        closed[idx + 1] * 2 +
        closed[idx - width] * 2 +
        closed[idx + width] * 2 +
        closed[idx - width - 1] +
        closed[idx - width + 1] +
        closed[idx + width - 1] +
        closed[idx + width + 1];
      feathered[idx] = Math.round(g / 16);
    }
  }

  // Step C: Compose full-res original RGB + refined soft alpha + White Fringe Decontamination
  const out = Buffer.allocUnsafe(pixelCount * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const p4 = idx * 4;
      const a = feathered[idx];

      let r = srcRaw.data[p4];
      let g = srcRaw.data[p4 + 1];
      let b = srcRaw.data[p4 + 2];

      // Decontaminate white/grey spill on semi-transparent boundary pixels
      if (a > 6 && a < 235) {
        let fr = 0;
        let fg = 0;
        let fb = 0;
        let count = 0;
        const rad = 2;
        for (let dy = -rad; dy <= rad; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= height) continue;
          for (let dx = -rad; dx <= rad; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= width) continue;
            const nIdx = ny * width + nx;
            if (feathered[nIdx] >= 235) {
              const np4 = nIdx * 4;
              fr += srcRaw.data[np4];
              fg += srcRaw.data[np4 + 1];
              fb += srcRaw.data[np4 + 2];
              count++;
            }
          }
        }
        if (count > 0) {
          const avgR = fr / count;
          const avgG = fg / count;
          const avgB = fb / count;
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          const fgLuma = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;
          // If edge pixel is noticeably brighter/whiter than true foreground, pull spill away
          const spillFactor = luma > fgLuma + 18 ? Math.min(0.85, (235 - a) / 210) : Math.min(0.45, (235 - a) / 240);
          r = Math.round(r * (1 - spillFactor) + avgR * spillFactor);
          g = Math.round(g * (1 - spillFactor) + avgG * spillFactor);
          b = Math.round(b * (1 - spillFactor) + avgB * spillFactor);
        }
      }

      out[p4] = r;
      out[p4 + 1] = g;
      out[p4 + 2] = b;
      out[p4 + 3] = a;
    }
  }

  let finalBuf = await sharp(out, { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 6 })
    .toBuffer();

  // Step D: Optional Natural Product Contact Shadow preserved on transparent PNG
  if (keepNaturalShadow) {
    let minX = width;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (feathered[y * width + x] > 180) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX > minX && maxY > 0) {
      const cx = Math.round((minX + maxX) / 2);
      const rx = Math.max(20, Math.round((maxX - minX) * 0.44));
      const ry = Math.max(8, Math.round(height * 0.032));
      const cy = Math.min(height - ry - 2, maxY + Math.round(ry * 0.2));
      const shadowSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="nsh" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#000000" stop-opacity="0.28"/>
            <stop offset="60%" stop-color="#000000" stop-opacity="0.10"/>
            <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#nsh)"/>
      </svg>`;
      finalBuf = await sharp(Buffer.from(shadowSvg))
        .composite([{ input: finalBuf }])
        .png({ compressionLevel: 6 })
        .toBuffer();
    }
  }

  return { buffer: finalBuf, width, height, refineMs: Date.now() - start };
}

/**
 * Connected-component border flood-fill emergency fallback matte (when all external AI APIs fail).
 * Only removes pixels connected to outer borders so interior subject whites are NEVER erased.
 */
async function removeBackgroundLocal(buffer) {
  const img = sharp(buffer).rotate().ensureAlpha();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const pixelCount = width * height;
  const out = Buffer.from(data);

  // Sample border perimeter colors (top, bottom, left, right)
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let bCount = 0;
  const stepX = Math.max(1, Math.floor(width / 24));
  const stepY = Math.max(1, Math.floor(height / 24));
  for (let x = 0; x < width; x += stepX) {
    for (const y of [1, Math.max(1, height - 2)]) {
      const p = (y * width + x) * channels;
      rSum += data[p];
      gSum += data[p + 1];
      bSum += data[p + 2];
      bCount++;
    }
  }
  for (let y = 0; y < height; y += stepY) {
    for (const x of [1, Math.max(1, width - 2)]) {
      const p = (y * width + x) * channels;
      rSum += data[p];
      gSum += data[p + 1];
      bSum += data[p + 2];
      bCount++;
    }
  }
  const bgR = rSum / Math.max(1, bCount);
  const bgG = gSum / Math.max(1, bCount);
  const bgB = bSum / Math.max(1, bCount);

  const visited = new Uint8Array(pixelCount);
  const bgMask = new Uint8Array(pixelCount);
  const queue = new Int32Array(pixelCount);
  let head = 0;
  let tail = 0;

  const hardTol = 42;
  const softTol = 74;

  const colorDist = (idx) => {
    const p = idx * channels;
    const dr = data[p] - bgR;
    const dg = data[p + 1] - bgG;
    const db = data[p + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  // Seed flood fill from all 4 outer edges
  const trySeed = (x, y) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    if (colorDist(idx) <= softTol) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };
  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
    trySeed(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const dist = colorDist(cur);
    bgMask[cur] = dist <= hardTol ? 255 : Math.round(((softTol - dist) / (softTol - hardTol)) * 255);

    const cx = cur % width;
    const cy = (cur - cx) / width;
    const pCur = cur * channels;

    const neighbors = [
      cx > 0 ? cur - 1 : -1,
      cx < width - 1 ? cur + 1 : -1,
      cy > 0 ? cur - width : -1,
      cy < height - 1 ? cur + width : -1,
    ];
    for (const n of neighbors) {
      if (n < 0 || visited[n]) continue;
      const nDist = colorDist(n);
      const pN = n * channels;
      const localDiff = Math.sqrt(
        (data[pN] - data[pCur]) ** 2 +
          (data[pN + 1] - data[pCur + 1]) ** 2 +
          (data[pN + 2] - data[pCur + 2]) ** 2
      );
      if (nDist <= softTol && localDiff < 36) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  for (let i = 0; i < pixelCount; i++) {
    if (bgMask[i] > 0) {
      out[i * channels + 3] = Math.max(0, Math.round((out[i * channels + 3] * (255 - bgMask[i])) / 255));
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

async function addWatermark(buffer, label = 'Made with ZEISS') {
  const meta = await sharp(buffer).metadata();
  const width = meta.width || 1000;
  const height = meta.height || 1000;
  const fontSize = Math.max(12, Math.min(20, Math.round(width * 0.016)));
  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <text x="${width - 18}" y="${height - 16}" text-anchor="end" fill="#1A1A18" fill-opacity="0.20" font-family="sans-serif" font-size="${fontSize}" font-weight="600">${escapeXml(label)}</text>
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
  prepareImageForAI,
  refineAlphaMatte,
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
