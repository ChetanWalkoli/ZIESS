const mongoose = require('mongoose');

let mongoConnected = false;

function validateEnvVars() {
  const recommended = [
    'MONGO_URI',
    'JWT_SECRET',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ];
  const missing = [];
  for (const key of recommended) {
    if (!process.env[key]?.trim()) {
      console.warn(`env: missing ${key}`);
      missing.push(key);
    }
  }
  return missing;
}

async function connectDB() {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    console.warn('mongodb: MONGO_URI not set, using local store');
    mongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    mongoConnected = true;
    console.log('mongodb connected');
    return true;
  } catch (err) {
    console.error(`mongodb failed: ${err.message} (check MONGO_URI and Atlas IP whitelist)`);
    console.warn('mongodb: falling back to local store');
    mongoConnected = false;
    return false;
  }
}

function isMongoConnected() {
  return mongoConnected && mongoose.connection.readyState === 1;
}

module.exports = { connectDB, isMongoConnected, validateEnvVars };
