const mongoose = require('mongoose');

const batchItemSchema = new mongoose.Schema(
  {
    filename: String,
    originalUrl: String,
    processedUrl: String,
    status: { type: String, enum: ['queued', 'processing', 'done', 'failed'], default: 'queued' },
    error: String,
  },
  { _id: false }
);

const batchSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    operation: { type: String, default: 'bg-remove' },
    prompt: { type: String, default: '' },
    total: { type: Number, default: 0 },
    completed: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    status: { type: String, enum: ['queued', 'processing', 'done', 'failed'], default: 'queued' },
    items: { type: [batchItemSchema], default: [] },
    zipUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Batch', batchSchema);
