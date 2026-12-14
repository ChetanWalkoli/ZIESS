const sharp = require('sharp');
const { store } = require('../config/localStore');
const { fetchUrlAsBuffer, uploadBuffer } = require('../services/cloudinary.service');
const { createPassportPrintSheet } = require('../services/image.service');
const { runAgentPipeline } = require('../agents/orchestrator.agent');
const { hasEnoughCredits, deductCredits } = require('../services/credit.service');
const { CREDIT_COSTS } = require('../utils/constants');

const QUICK_PROMPTS = {
  amazon: 'Make it Amazon ready: remove background, pure white backdrop, studio shadow, 1000x1000',
  meesho: 'Make it Meesho ready product listing photo on clean pure white background with crisp lighting',
  passport: 'Passport photo bana do 35x45mm pure white background @ 300 DPI',
  'passport-blue': 'Passport photo bana do 35x45mm blue background @ 300 DPI',
  diwali: 'Diwali festival poster bana do with warm gold festive background and offer headline',
  thumbnail: 'Make a high contrast YouTube thumbnail 1280x720 with studio backdrop and bold title',
  headshot: 'Make a LinkedIn corporate headshot with dark studio backdrop and balanced portrait lighting',
};

async function executeAgentRequest(req, res, next, resolvedPrompt) {
  try {
    const check = await hasEnoughCredits(req.user._id, CREDIT_COSTS.AGENT_RUN);
    if (!check.ok) {
      return res.status(402).json({
        error: 'Agent mode needs 2 credits. Please buy a credit pack to continue.',
        code: 'INSUFFICIENT_CREDITS',
        credits: check.credits,
      });
    }

    const { imageId, imageUrl, generateSheet, keepNaturalShadow, qualityMode } = req.body || {};
    let existing = imageId ? await store.findImageById(imageId) : null;
    let sourceUrl = existing?.originalUrl || imageUrl;

    if (!sourceUrl) {
      return res.status(400).json({ error: 'Upload an image first before running Agent Mode.' });
    }

    const inputBuffer = await fetchUrlAsBuffer(sourceUrl);
    const result = await runAgentPipeline({
      buffer: inputBuffer,
      prompt: resolvedPrompt,
      options: {
        keepNaturalShadow: typeof keepNaturalShadow === 'boolean' ? keepNaturalShadow : undefined,
        qualityMode: qualityMode || 'balanced',
      },
    });

    const meta = await sharp(result.buffer).metadata();
    const uploaded = await uploadBuffer(result.buffer, {
      folder: 'agent',
      format: 'png',
      preserveTransparency: true,
    });

    let sheetUrl = null;
    if (result.category === 'passport' || generateSheet) {
      const sheetBuf = await createPassportPrintSheet(result.buffer);
      const sheetUpload = await uploadBuffer(sheetBuf, { folder: 'sheets', format: 'png' });
      sheetUrl = sheetUpload.url;
    }

    const updatedUser = await deductCredits(req.user._id, CREDIT_COSTS.AGENT_RUN);

    const record = existing
      ? await store.updateImage(existing._id, {
          processedUrl: uploaded.url,
          previewUrl: uploaded.previewUrl || uploaded.url,
          thumbnailUrl: uploaded.previewUrl || uploaded.url,
          type: result.category || 'agent',
          prompt: resolvedPrompt,
          agentSteps: result.steps,
          criticFeedback: result.critic,
          width: meta.width || 0,
          height: meta.height || 0,
          size: uploaded.bytes,
          status: 'done',
        })
      : await store.createImage({
          userId: req.user._id,
          originalUrl: sourceUrl,
          processedUrl: uploaded.url,
          previewUrl: uploaded.previewUrl || uploaded.url,
          thumbnailUrl: uploaded.previewUrl || uploaded.url,
          type: result.category || 'agent',
          prompt: resolvedPrompt,
          agentSteps: result.steps,
          criticFeedback: result.critic,
          width: meta.width || 0,
          height: meta.height || 0,
          size: uploaded.bytes,
          format: 'png',
          status: 'done',
        });

    res.json({
      image: record,
      summary: result.summary,
      planner: result.planner,
      steps: result.steps,
      critic: result.critic,
      sheetUrl,
      credits: updatedUser.credits,
    });
  } catch (err) {
    next(err);
  }
}

async function agentChat(req, res, next) {
  const prompt = (req.body?.prompt || '').trim();
  if (!prompt) {
    return res.status(400).json({ error: 'Please tell the agent what edit you want (English or Hinglish).' });
  }
  return executeAgentRequest(req, res, next, prompt);
}

async function quickPrompt(req, res, next) {
  const chip = (req.body?.chip || 'amazon').toLowerCase();
  const prompt = QUICK_PROMPTS[chip] || req.body?.prompt || QUICK_PROMPTS.amazon;
  return executeAgentRequest(req, res, next, prompt);
}

module.exports = { agentChat, quickPrompt, QUICK_PROMPTS };
