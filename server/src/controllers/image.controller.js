const sharp = require('sharp');
const { store } = require('../config/localStore');
const { uploadBuffer, fetchUrlAsBuffer } = require('../services/cloudinary.service');
const { removeBackground } = require('../services/ai.service');
const {
  changeBackground,
  resizeImage,
  applyFilter,
  addTextOverlay,
  addWatermark,
  createPassportPrintSheet,
  convertFormat,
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

    const meta = await sharp(buffer).metadata();
    const uploaded = await uploadBuffer(buffer, {
      folder: 'originals',
      format: meta.format === 'jpeg' ? 'jpg' : 'png',
    });

    const record = await store.createImage({
      userId: req.user._id,
      originalUrl: uploaded.url,
      processedUrl: uploaded.url,
      thumbnailUrl: uploaded.url,
      type: 'upload',
      width: meta.width || 0,
      height: meta.height || 0,
      size: uploaded.bytes || buffer.length,
      format: meta.format === 'jpeg' ? 'jpg' : 'png',
      status: 'done',
    });

    res.status(201).json({ image: record });
  } catch (err) {
    next(err);
  }
}

async function removeBg(req, res, next) {
  try {
    const check = await hasEnoughCredits(req.user._id, CREDIT_COSTS.BG_REMOVE);
    if (!check.ok) {
      return res.status(402).json({
        error: 'Not enough credits. Please top up your credit pack.',
        code: 'INSUFFICIENT_CREDITS',
        credits: check.credits,
      });
    }

    const { imageId, imageUrl } = req.body || {};
    let sourceUrl = imageUrl;
    let existingRecord = null;

    if (imageId) {
      existingRecord = await store.findImageById(imageId);
      if (existingRecord) sourceUrl = existingRecord.originalUrl;
    }

    let inputBuffer;
    if (req.file?.buffer) {
      inputBuffer = req.file.buffer;
      const orig = await uploadBuffer(inputBuffer, { folder: 'originals', format: 'png' });
      sourceUrl = orig.url;
    } else if (sourceUrl) {
      inputBuffer = await fetchUrlAsBuffer(sourceUrl);
    } else {
      return res.status(400).json({ error: 'Provide imageId, imageUrl, or an uploaded file.' });
    }

    const aiRes = await removeBackground(inputBuffer);
    const meta = await sharp(aiRes.buffer).metadata();
    const uploaded = await uploadBuffer(aiRes.buffer, { folder: 'processed', format: 'png' });

    const updatedUser = await deductCredits(req.user._id, CREDIT_COSTS.BG_REMOVE);

    const record = existingRecord
      ? await store.updateImage(existingRecord._id, {
          processedUrl: uploaded.url,
          thumbnailUrl: uploaded.url,
          type: 'bg-remove',
          width: meta.width || 0,
          height: meta.height || 0,
          size: uploaded.bytes,
          status: 'done',
        })
      : await store.createImage({
          userId: req.user._id,
          originalUrl: sourceUrl,
          processedUrl: uploaded.url,
          thumbnailUrl: uploaded.url,
          type: 'bg-remove',
          width: meta.width || 0,
          height: meta.height || 0,
          size: uploaded.bytes,
          format: 'png',
          status: 'done',
        });

    res.json({
      image: record,
      provider: aiRes.provider,
      credits: updatedUser.credits,
    });
  } catch (err) {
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
      quality = 92,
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
      const sheetUpload = await uploadBuffer(sheetBuf, { folder: 'sheets', format: 'png' });
      sheetUrl = sheetUpload.url;
    }

    const isFreeWatermark = req.user.plan === 'free' && req.body?.applyWatermark === true;
    if (isFreeWatermark) {
      workingBuffer = await addWatermark(workingBuffer);
    }

    const finalBuf = await convertFormat(workingBuffer, format, quality);
    const meta = await sharp(finalBuf).metadata();
    const safeFormat = format === 'jpeg' ? 'jpg' : format;
    const uploaded = await uploadBuffer(finalBuf, { folder: 'processed', format: safeFormat });

    const record = existing
      ? await store.updateImage(existing._id, {
          processedUrl: uploaded.url,
          thumbnailUrl: uploaded.url,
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
          thumbnailUrl: uploaded.url,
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
    const rawBuf = await fetchUrlAsBuffer(image.processedUrl || image.originalUrl);
    const outBuf = await convertFormat(rawBuf, format, req.query.quality || 92);

    const ext = format === 'jpeg' ? 'jpg' : format;
    const mime = ext === 'jpg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';

    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Disposition', `attachment; filename="zeiss-${image._id}.${ext}"`);
    res.send(outBuf);
  } catch (err) {
    next(err);
  }
}

module.exports = { uploadImage, removeBg, editImage, getHistory, deleteImage, downloadImage };
