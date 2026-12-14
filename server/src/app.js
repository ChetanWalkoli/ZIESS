const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { UPLOADS_DIR } = require('./config/localStore');
const { isMongoConnected } = require('./config/db');
const { isCloudinaryConfigured } = require('./config/cloudinary');
const { isGeminiConfigured } = require('./config/gemini');
const { getRazorpayMode } = require('./config/razorpay');
const { isRedisConfigured } = require('./config/redis');
const { isHFConfigured, isReplicateConfigured } = require('./services/ai.service');
const { apiLimiter } = require('./middlewares/rateLimit.middleware');
const { errorMiddleware } = require('./middlewares/error.middleware');

const authRoutes = require('./routes/auth.routes');
const imageRoutes = require('./routes/image.routes');
const agentRoutes = require('./routes/agent.routes');
const paymentRoutes = require('./routes/payment.routes');
const batchRoutes = require('./routes/batch.routes');
const adminRoutes = require('./routes/admin.routes');
const publicApiRoutes = require('./routes/api.routes');

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',') : ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Static serving for local fallback uploads
app.use('/uploads', express.static(UPLOADS_DIR));

app.use('/api', apiLimiter);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'ZEISS Agentic AI Photo Studio API',
    timestamp: new Date().toISOString(),
    providers: {
      database: isMongoConnected() ? 'mongodb-atlas' : 'local-json-fallback',
      storage: isCloudinaryConfigured ? 'cloudinary' : 'local-uploads-fallback',
      agentBrain: isGeminiConfigured ? 'gemini-2.0-flash' : 'hinglish-planner-fallback',
      bgRemoval: isHFConfigured()
        ? 'huggingface-rmbg-1.4'
        : isReplicateConfigured()
          ? 'replicate-rembg'
          : 'sharp-local-matte-fallback',
      upscale: isReplicateConfigured() ? 'replicate-esrgan' : 'sharp-lanczos3-fallback',
      bgGeneration: isReplicateConfigured() ? 'replicate-flux-schnell' : 'studio-backdrop-fallback',
      payments: `razorpay-${getRazorpayMode()}`,
      queue: isRedisConfigured ? 'bullmq-redis' : 'in-memory-async-fallback',
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/image', imageRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/batch', batchRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/v1', publicApiRoutes);

app.use(errorMiddleware);

module.exports = app;
