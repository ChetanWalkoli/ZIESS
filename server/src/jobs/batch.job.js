const { Queue, Worker } = require('bullmq');
const { redisConnection, isRedisConfigured } = require('../config/redis');
const { store } = require('../config/localStore');
const { fetchUrlAsBuffer, uploadBuffer } = require('../services/cloudinary.service');
const { removeBackground } = require('../services/ai.service');
const { runAgentPipeline } = require('../agents/orchestrator.agent');
const { createZipFromItems } = require('../services/image.service');

const MAX_PARALLEL = 3;

const OPERATION_PROMPTS = {
  amazon: 'Make it Amazon ready with pure white background and shadow',
  meesho: 'Make it Meesho ready product photo with pure white background',
  passport: 'Make passport photo 35x45mm with pure white background',
  upscale: 'Upscale 2x HD and enhance studio clarity',
};

async function processBatchJob(batchId) {
  const batch = await store.findBatchById(batchId);
  if (!batch) return;

  await store.updateBatch(batchId, { status: 'processing' });
  const updatedItems = [...batch.items];
  let completed = 0;
  let failed = 0;
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < updatedItems.length) {
      const idx = nextIndex++;
      updatedItems[idx].status = 'processing';
      await store.updateBatch(batchId, { items: updatedItems });

      try {
        const inputBuffer = await fetchUrlAsBuffer(updatedItems[idx].originalUrl);
        let outputBuffer;

        if (batch.operation === 'bg-remove') {
          const res = await removeBackground(inputBuffer, { qualityMode: 'balanced' });
          outputBuffer = res.buffer;
        } else {
          const prompt =
            batch.prompt || OPERATION_PROMPTS[batch.operation] || 'Remove background and studio enhance';
          const res = await runAgentPipeline({ buffer: inputBuffer, prompt });
          outputBuffer = res.buffer;
        }

        const uploaded = await uploadBuffer(outputBuffer, {
          folder: 'batch',
          format: 'png',
          preserveTransparency: true,
        });

        updatedItems[idx].processedUrl = uploaded.url;
        updatedItems[idx].status = 'done';
        completed++;
      } catch (err) {
        updatedItems[idx].status = 'failed';
        updatedItems[idx].error = err.message;
        failed++;
      }

      await store.updateBatch(batchId, {
        items: updatedItems,
        completed,
        failed,
      });
    }
  }

  // Run max 3 parallel workers at a time (prevents AI timeouts & keeps progress live)
  const workerCount = Math.min(MAX_PARALLEL, updatedItems.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));

  let zipUrl = '';
  try {
    if (completed > 0) {
      const zipRes = await createZipFromItems(updatedItems, batchId);
      zipUrl = zipRes.zipUrl;
    }
  } catch (err) {
    console.warn('batch: zip creation failed:', err.message);
  }

  await store.updateBatch(batchId, {
    status: completed > 0 ? 'done' : 'failed',
    completed,
    failed,
    items: updatedItems,
    zipUrl,
  });
}

let batchQueue = null;
let batchWorker = null;

if (isRedisConfigured && redisConnection) {
  batchQueue = new Queue('zeiss-batch', { connection: redisConnection });
  batchWorker = new Worker(
    'zeiss-batch',
    async (job) => {
      await processBatchJob(job.data.batchId);
    },
    { connection: redisConnection }
  );
  batchWorker.on('failed', (job, err) => {
    console.error(`batch worker failed (${job?.id}):`, err.message);
  });
}

async function enqueueBatchJob(batchId) {
  if (batchQueue) {
    await batchQueue.add('process-batch', { batchId });
    return { mode: 'bullmq-redis' };
  }
  setImmediate(() => {
    processBatchJob(batchId).catch((err) => {
      console.error('batch queue error:', err.message);
    });
  });
  return { mode: 'in-memory-async' };
}

module.exports = { enqueueBatchJob, processBatchJob };
