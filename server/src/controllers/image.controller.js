const crypto = require('crypto');
const sharp = require('sharp');
const { store } = require('../config/localStore');
const {
  uploadBuffer,
  fetchUrlAsBuffer,
  buildPreviewUrl,
  buildDownloadUrl,
} = require('../services/cloudinary.service');
const { removeBackground } = require('../services/ai.service');
const {
  changeBackground,
  resizeImage,
  applyFilter,
  addTextOverlay,
  addWatermark,
  createPassportPrintSheet,
  convertFormat,
  inspectImageStats,
} = require('../services/image.service');
const { deductCredits, hasEnoughCredits } = require('../services/credit.service');
const { CREDIT_COSTS } = require('../utils/constants');

async function uploadImage(req, res, next) {
  try {
    let buffer;
    if (req.file?.buffer) {
      buffer = req.file.buffer;
    } else if (req.body?.imageUrl) {
      buffer = await fetchUrlAsBuffer(req.body.imageUrl);
    } else if (req.body?.imageData) {
      buffer = await fetchUrlAsBuffer(req.body.imageData);
    } else {
      return res.status(400).json({ error: 'Please provide an image file, data URL, or image URL.' });
    }

    const stats = await inspectImageStats(buffer);
    const inputHash = crypto.createHash('sha256').update(buffer).digest('hex');

    // Preserve original resolution & quality (convert WEBP to PNG so downstream AI gets crisp input)
    const fmt = stats.format === 'jpeg' || stats.format === 'jpg' ? 'jpg' : 'png';
    const uploadBuf = stats.format === 'webp' ? await sharp(buffer).png().toBuffer() : buffer;

    const uploaded = await uploadBuffer(uploadBuf, {
      folder: 'originals',
      format: fmt,
      preserveTransparency: fmt === 'png',
    });

    const record = await store.createImage({
      userId: req.user._id,
      originalUrl: uploaded.url,
      processedUrl: uploaded.url,
      previewUrl: uploaded.previewUrl || uploaded.url,
      thumbnailUrl: uploaded.previewUrl || uploaded.url,
      inputHash,
      type: 'upload',
      width: stats.width || 0,
      height: stats.height || 0,
      size: uploaded.bytes || buffer.length,
      format: fmt,
      status: 'done',
    });

    res.status(201).json({
      success: true,
      image: record,
      originalUrl: record.originalUrl,
      previewUrl: record.previewUrl,
      width: record.width,
      height: record.height,
      diagnostics: {
        meanBrightness: stats.meanBrightness,
        isLowLight: stats.meanBrightness < 55,
      },
    });
  } catch (err) {
    console.error('image upload failed:', err.message);
    next(err);
  }
}

async function removeBg(req, res, next) {
  try {
    const {
      imageId,
      imageUrl,
      qualityMode = 'balanced',
      keepNaturalShadow = false,
      forceFallback = false,
    } = req.body || {};

    let sourceUrl = imageUrl;
    let existingRecord = null;

    if (imageId) {
      existingRecord = await store.findImageById(imageId);
      if (existingRecord) sourceUrl = existingRecord.originalUrl;
    }

    let inputBuffer;
    if (req.file?.buffer) {
      inputBuffer = req.file.buffer;
      const orig = await uploadBuffer(inputBuffer, { folder: 'originals', format: 'png', preserveTransparency: true });
      sourceUrl = orig.url;
    } else if (sourceUrl) {
      inputBuffer = await fetchUrlAsBuffer(sourceUrl);
    } else {
      return res.status(400).json({ error: 'Provide imageId, imageUrl, or an uploaded file.' });
    }

    const inputHash = crypto.createHash('sha256').update(inputBuffer).digest('hex');
    const safeQuality = ['fast', 'balanced', 'high'].includes(qualityMode) ? qualityMode : 'balanced';

    // 1. Check SHA-256 cache (save credits & skip redundant AI call!)
    if (!forceFallback && !keepNaturalShadow) {
      const cached = await store.findCachedBgRemove(inputHash, safeQuality);
      if (cached) {
        console.log(`bg-remove: cache hit (quality=${safeQuality}, 0 credits)`);
        const record = existingRecord
          ? await store.updateImage(existingRecord._id, {
              processedUrl: cached.processedUrl,
              previewUrl: cached.previewUrl || buildPreviewUrl(cached.processedUrl),
              thumbnailUrl: cached.previewUrl || buildPreviewUrl(cached.processedUrl),
              inputHash,
              qualityMode: safeQuality,
              provider: `${cached.provider || 'cached'} (cache)`,
              processingMs: 12,
              type: 'bg-remove',
              width: cached.width || existingRecord.width,
              height: cached.height || existingRecord.height,
              status: 'done',
            })
          : cached;

        const previewUrl = record.previewUrl || buildPreviewUrl(record.processedUrl);
        const downloadUrl = buildDownloadUrl(record.processedUrl, 'png');
        const modelUsed = `${cached.provider || 'hf-briaai-rmbg-2.0'} (cached)`;

        return res.json({
          success: true,
          originalUrl: record.originalUrl || sourceUrl,
          previewUrl,
          downloadUrl,
          width: record.width || 0,
          height: record.height || 0,
          modelUsed,
          timeTaken: 12,
          creditsLeft: req.user.credits,
          image: record,
          provider: modelUsed,
          processingMs: 12,
          cached: true,
          credits: req.user.credits,
        });
      }
    }

    // 2. Credit check (only when not served from cache)
    const check = await hasEnoughCredits(req.user._id, CREDIT_COSTS.BG_REMOVE);
    if (!check.ok) {
      return res.status(402).json({
        error: 'Not enough credits. Please top up your credit pack.',
        code: 'INSUFFICIENT_CREDITS',
        credits: check.credits,
      });
    }

    // 3. Run High-Quality RMBG-2.0 -> Replicate -> Edge Refinement pipeline
    const aiRes = await removeBackground(inputBuffer, {
      qualityMode: safeQuality,
      keepNaturalShadow: Boolean(keepNaturalShadow),
      forceFallback: Boolean(forceFallback),
    });

    // 4. Upload lossless full-res transparent PNG to Cloudinary
    const uploaded = await uploadBuffer(aiRes.buffer, {
      folder: 'processed',
      format: 'png',
      preserveTransparency: true,
    });

    const updatedUser = await deductCredits(req.user._id, CREDIT_COSTS.BG_REMOVE);

    const record = existingRecord
      ? await store.updateImage(existingRecord._id, {
          processedUrl: uploaded.url,
          previewUrl: uploaded.previewUrl || uploaded.url,
          thumbnailUrl: uploaded.previewUrl || uploaded.url,
          inputHash,
          qualityMode: aiRes.qualityMode,
          provider: aiRes.provider,
          processingMs: aiRes.processingMs,
          type: 'bg-remove',
          width: aiRes.width || 0,
          height: aiRes.height || 0,
          size: uploaded.bytes,
          format: 'png',
          status: 'done',
        })
      : await store.createImage({
          userId: req.user._id,
          originalUrl: sourceUrl,
          processedUrl: uploaded.url,
          previewUrl: uploaded.previewUrl || uploaded.url,
          thumbnailUrl: uploaded.previewUrl || uploaded.url,
          inputHash,
          qualityMode: aiRes.qualityMode,
          provider: aiRes.provider,
          processingMs: aiRes.processingMs,
          type: 'bg-remove',
          width: aiRes.width || 0,
          height: aiRes.height || 0,
          size: uploaded.bytes,
          format: 'png',
          status: 'done',
        });

    const previewUrl = uploaded.previewUrl || uploaded.url;
    const downloadUrl = uploaded.downloadUrl || uploaded.url;

    res.json({
      success: true,
      originalUrl: record.originalUrl || sourceUrl,
      previewUrl,
      downloadUrl,
      width: aiRes.width || record.width || 0,
      height: aiRes.height || record.height || 0,
      modelUsed: aiRes.provider,
      timeTaken: aiRes.processingMs,
      creditsLeft: updatedUser.credits,
      image: record,
      provider: aiRes.provider,
      processingMs: aiRes.processingMs,
      cached: false,
      isLowLight: aiRes.isLowLight,
      credits: updatedUser.credits,
    });
  } catch (err) {
    console.error('bg-remove failed:', err.message);
    next(err);
  }
}

async function editImage(req, res, next) {
  try {
    const {
      imageId,
      imageData,
      background,
      filter,
      preset,
      textOverlay,
      format = 'png',
      quality = 94,
      passportSheet = false,
      type = 'manual',
    } = req.body || {};

    let existing = imageId ? await store.findImageById(imageId) : null;
    let workingBuffer;

    if (imageData) {
      workingBuffer = await fetchUrlAsBuffer(imageData);
    } else if (existing) {
      workingBuffer = await fetchUrlAsBuffer(existing.processedUrl || existing.originalUrl);
    } else {
      return res.status(400).json({ error: 'Provide imageId or exported canvas imageData.' });
    }

    if (background) {
      workingBuffer = await changeBackground(workingBuffer, background);
    }
    if (filter && filter !== 'none') {
      workingBuffer = await applyFilter(workingBuffer, filter);
    }
    if (preset) {
      workingBuffer = await resizeImage(workingBuffer, preset);
    }
    if (textOverlay?.text) {
      workingBuffer = await addTextOverlay(workingBuffer, textOverlay);
    }

    let sheetUrl = null;
    if (passportSheet) {
      const sheetBuf = await createPassportPrintSheet(workingBuffer);
      const sheetUpload = await uploadBuffer(sheetBuf, { folder: 'sheets', format: 'png', preserveTransparency: true });
      sheetUrl = sheetUpload.url;
    }

    const isFreeWatermark = req.user.plan === 'free' && req.body?.applyWatermark === true;
    if (isFreeWatermark) {
      workingBuffer = await addWatermark(workingBuffer);
    }

    const finalBuf = await convertFormat(workingBuffer, format, quality);
    const meta = await sharp(finalBuf).metadata();
    const safeFormat = format === 'jpeg' ? 'jpg' : format;
    const uploaded = await uploadBuffer(finalBuf, {
      folder: 'processed',
      format: safeFormat,
      preserveTransparency: safeFormat === 'png',
    });

    const record = existing
      ? await store.updateImage(existing._id, {
          processedUrl: uploaded.url,
          previewUrl: uploaded.previewUrl || uploaded.url,
          thumbnailUrl: uploaded.previewUrl || uploaded.url,
          type,
          width: meta.width || 0,
          height: meta.height || 0,
          size: uploaded.bytes,
          format: safeFormat,
          isWatermarked: isFreeWatermark,
        })
      : await store.createImage({
          userId: req.user._id,
          originalUrl: uploaded.url,
          processedUrl: uploaded.url,
          previewUrl: uploaded.previewUrl || uploaded.url,
          thumbnailUrl: uploaded.previewUrl || uploaded.url,
          type,
          width: meta.width || 0,
          height: meta.height || 0,
          size: uploaded.bytes,
          format: safeFormat,
          isWatermarked: isFreeWatermark,
        });

    res.json({ image: record, sheetUrl });
  } catch (err) {
    next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const { type, search } = req.query;
    const images = await store.listImagesByUser(req.user._id, { type, search });
    res.json({ images });
  } catch (err) {
    next(err);
  }
}

async function deleteImage(req, res, next) {
  try {
    const removed = await store.deleteImage(req.params.id, req.user._id);
    if (!removed) {
      return res.status(404).json({ error: 'Image not found.' });
    }
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}

async function downloadImage(req, res, next) {
  try {
    const image = await store.findImageById(req.params.id);
    if (!image || String(image.userId) !== String(req.user._id)) {
      return res.status(404).json({ error: 'Image not found.' });
    }
    const format = (req.query.format || image.format || 'png').toLowerCase();
    // Always fetch FULL ORIGINAL-RES processedUrl (never previewUrl!)
    const sourceFullUrl = image.processedUrl || image.originalUrl;
    let rawBuf = await fetchUrlAsBuffer(sourceFullUrl);

    // Subtle 20% bottom-right watermark for free users; zero watermark for pro/team
    if (req.user.plan === 'free') {
      rawBuf = await addWatermark(rawBuf, 'Made with ZEISS');
    }

    // PNG preserves full transparency (no white flatten); JPG flattens to pure white #FFFFFF
    const outBuf = await convertFormat(rawBuf, format, req.query.quality || 95);

    const ext = format === 'jpeg' ? 'jpg' : format;
    const mime = ext === 'jpg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';

    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Disposition', `attachment; filename="ziess-${image._id}.${ext}"`);
    res.send(outBuf);
  } catch (err) {
    console.error('image download failed:', err.message);
    next(err);
  }
}

module.exports = { uploadImage, removeBg, editImage, getHistory, deleteImage, downloadImage };
