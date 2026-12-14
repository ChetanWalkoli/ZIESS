const crypto = require('crypto');
const { verifyToken } = require('../utils/generateToken');
const { store } = require('../config/localStore');

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    const decoded = verifyToken(token);
    const user = await store.findUserById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'Account not found. Please sign in again.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

async function apiKeyMiddleware(req, res, next) {
  try {
    const rawKey = req.headers['x-api-key'];
    if (!rawKey) {
      return res.status(401).json({ error: 'Missing x-api-key header.' });
    }
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const record = await store.findApiKeyByHash(keyHash);
    if (!record) {
      return res.status(401).json({ error: 'Invalid or revoked API key.' });
    }
    const user = await store.findUserById(record.userId);
    if (!user) {
      return res.status(401).json({ error: 'API key owner not found.' });
    }
    await store.touchApiKey(record._id);
    req.user = user;
    req.apiKey = record;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'API key authentication failed.' });
  }
}

module.exports = { authMiddleware, apiKeyMiddleware };
