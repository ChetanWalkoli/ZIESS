require('dotenv').config();
const app = require('./app');
const { connectDB, validateEnvVars } = require('./config/db');
const { verifyCloudinaryConnection } = require('./config/cloudinary');
const { logRazorpayStatus } = require('./config/razorpay');
const { logAIProvidersStatus } = require('./services/ai.service');
const { cleanupOldArchives } = require('./jobs/cleanup.job');

const PORT = Number(process.env.PORT) || 5000;

async function bootstrap() {
  validateEnvVars();
  await connectDB();
  await verifyCloudinaryConnection();
  logRazorpayStatus();
  logAIProvidersStatus();
  cleanupOldArchives();

  app.listen(PORT, () => {
    console.log(`server listening on http://localhost:${PORT}`);
  });
}

bootstrap();
