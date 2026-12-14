const mongoose = require('mongoose');

const agentStepSchema = new mongoose.Schema(
  {
    tool: { type: String, required: true },
    label: { type: String, default: '' },
    params: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ['pending', 'running', 'done', 'failed', 'retried'], default: 'done' },
    durationMs: { type: Number, default: 0 },
  },
  { _id: false }
);

const imageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalUrl: { type: String, required: true },
    processedUrl: { type: String, default: '' },
    previewUrl: { type: String, default: '' },
    thumbnailUrl: { type: String, default: '' },
    inputHash: { type: String, index: true, default: '' },
    qualityMode: { type: String, enum: ['fast', 'balanced', 'high'], default: 'balanced' },
    provider: { type: String, default: '' },
    processingMs: { type: Number, default: 0 },
    type: {
      type: String,
      enum: ['upload', 'bg-remove', 'upscale', 'passport', 'product', 'thumbnail', 'headshot', 'agent', 'manual', 'batch'],
      default: 'upload',
    },
    prompt: { type: String, default: '' },
    agentSteps: { type: [agentStepSchema], default: [] },
    criticFeedback: { type: mongoose.Schema.Types.Mixed, default: null },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    size: { type: Number, default: 0 },
    format: { type: String, enum: ['png', 'jpg', 'jpeg', 'webp'], default: 'png' },
    isWatermarked: { type: Boolean, default: false },
    status: { type: String, enum: ['processing', 'done', 'failed'], default: 'done' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Image', imageSchema);
