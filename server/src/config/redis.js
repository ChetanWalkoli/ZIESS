const IORedis = require('ioredis');

const isRedisConfigured = Boolean(process.env.REDIS_URL?.trim());
let redisConnection = null;

if (isRedisConfigured) {
  try {
    redisConnection = new IORedis(process.env.REDIS_URL.trim(), {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
    redisConnection.on('error', (err) => {
      console.warn('[Redis] Connection error:', err.message);
    });
  } catch (err) {
    console.warn('[Redis] Failed to initialize, falling back to in-memory queue:', err.message);
    redisConnection = null;
  }
}

module.exports = { redisConnection, isRedisConfigured: Boolean(redisConnection) };
