const path = require('path');
const fs = require('fs');
const { store, UPLOADS_DIR } = require('../config/localStore');
const { uploadBuffer } = require('../services/cloudinary.service');
const { hasEnoughCredits, deductCredits } = require('../services/credit.service');
const { enqueueBatchJob } = require('../jobs/batch.job');

async function uploadBatchImages(req, res, next) {
  try {
    const files = req.files || [];
    if (!files.length) {
      return res.status(400).json({ error: 'Please select at least 1 image for batch processing.' });
    }

    const operation = req.body?.operation || 'bg-remove';
    const prompt = req.body?.prompt || '';
    const cost = files.length;

    const check = await hasEnoughCredits(req.user._id, cost);
    if (!check.ok) {
      return res.status(402).json({
        error: `Batch requires ${cost} credits (${files.length} images × 1 credit). You have ${check.credits}.`,
        code: 'INSUFFICIENT_CREDITS',
        credits: check.credits,
      });
    }

    const items = [];
    for (const file of files) {
      const uploaded = await uploadBuffer(file.buffer, { folder: 'batch-originals', format: 'png' });
      items.push({
        filename: file.originalname,
        originalUrl: uploaded.url,
        processedUrl: '',
        status: 'queued',
      });
    }

    const updatedUser = await deductCredits(req.user._id, cost);

    const batch = await store.createBatch({
      userId: req.user._id,
      operation,
      prompt,
      total: items.length,
      completed: 0,
      failed: 0,
      status: 'queued',
      items,
      zipUrl: '',
    });

    const queueInfo = await enqueueBatchJob(batch._id);

    res.status(202).json({
      batch,
      queueMode: queueInfo.mode,
      credits: updatedUser.credits,
    });
  } catch (err) {
    next(err);
  }
}

async function getBatchStatus(req, res, next) {
  try {
    const batch = await store.findBatchById(req.params.id);
    if (!batch || String(batch.userId) !== String(req.user._id)) {
      return res.status(404).json({ error: 'Batch job not found.' });
    }
    res.json({ batch });
  } catch (err) {
    next(err);
  }
}

async function listBatches(req, res, next) {
  try {
    const batches = await store.listBatchesByUser(req.user._id);
    res.json({ batches });
  } catch (err) {
    next(err);
  }
}

async function downloadBatchZip(req, res, next) {
  try {
    const batch = await store.findBatchById(req.params.id);
    if (!batch || String(batch.userId) !== String(req.user._id)) {
      return res.status(404).json({ error: 'Batch job not found.' });
    }
    const zipFile = path.join(UPLOADS_DIR, 'zips', `zeiss-batch-${batch._id}.zip`);
    if (!fs.existsSync(zipFile)) {
      return res.status(404).json({ error: 'ZIP archive is not ready yet.' });
    }
    res.download(zipFile, `zeiss-batch-${batch._id}.zip`);
  } catch (err) {
    next(err);
  }
}

module.exports = { uploadBatchImages, getBatchStatus, listBatches, downloadBatchZip };
