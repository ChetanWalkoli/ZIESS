const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { isMongoConnected } = require('./db');
const User = require('../models/User.model');
const Image = require('../models/Image.model');
const Transaction = require('../models/Transaction.model');
const Coupon = require('../models/Coupon.model');
const Batch = require('../models/Batch.model');
const ApiKey = require('../models/ApiKey.model');

const UPLOADS_DIR = path.join(__dirname, '../../uploads');
const DB_FILE = path.join(UPLOADS_DIR, '_dev_db.json');

function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function genId() {
  return crypto.randomBytes(12).toString('hex');
}

let memoryDB = null;

function seedInitialData() {
  const now = new Date();
  const demoUserId = '65f000000000000000000001';
  const sellerUserId = '65f000000000000000000002';
  const studentUserId = '65f000000000000000000003';

  return {
    users: [
      {
        _id: demoUserId,
        googleId: 'demo-google-studio-owner',
        name: 'Aarav Sharma',
        email: 'demo@zeiss.studio',
        passwordHash: bcrypt.hashSync('zeiss123', 10),
        authProvider: 'both',
        emailVerified: true,
        resetPasswordToken: null,
        resetPasswordExpires: null,
        lastLoginAt: now.toISOString(),
        avatar: '',
        credits: 25,
        plan: 'pro',
        referralCode: 'ZEISS-AARAV',
        referredBy: null,
        totalImages: 14,
        isAdmin: true,
        createdAt: new Date(now.getTime() - 12 * 86400000).toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: sellerUserId,
        googleId: 'demo-google-meesho-seller',
        name: 'Priya Patel',
        email: 'priya@jaipurcrafts.in',
        passwordHash: bcrypt.hashSync('zeiss123', 8),
        avatar: '',
        credits: 48,
        plan: 'pro',
        referralCode: 'ZEISS-PRIYA',
        referredBy: demoUserId,
        totalImages: 62,
        isAdmin: false,
        createdAt: new Date(now.getTime() - 8 * 86400000).toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: studentUserId,
        googleId: 'demo-google-creator',
        name: 'Rohan Verma',
        email: 'rohan@vermacreates.in',
        passwordHash: bcrypt.hashSync('zeiss123', 8),
        avatar: '',
        credits: 5,
        plan: 'free',
        referralCode: 'ZEISS-ROHAN',
        referredBy: null,
        totalImages: 4,
        isAdmin: false,
        createdAt: new Date(now.getTime() - 3 * 86400000).toISOString(),
        updatedAt: now.toISOString(),
      },
    ],
    images: [],
    transactions: [
      {
        _id: genId(),
        userId: demoUserId,
        razorpayOrderId: 'order_zeiss_demo_001',
        razorpayPaymentId: 'pay_zeiss_demo_001',
        packId: 'creator',
        amount: 19900,
        creditsAdded: 50,
        status: 'paid',
        couponUsed: 'WELCOME50',
        createdAt: new Date(now.getTime() - 6 * 86400000).toISOString(),
      },
      {
        _id: genId(),
        userId: sellerUserId,
        razorpayOrderId: 'order_zeiss_demo_002',
        razorpayPaymentId: 'pay_zeiss_demo_002',
        packId: 'seller',
        amount: 69900,
        creditsAdded: 200,
        status: 'paid',
        couponUsed: '',
        createdAt: new Date(now.getTime() - 4 * 86400000).toISOString(),
      },
      {
        _id: genId(),
        userId: sellerUserId,
        razorpayOrderId: 'order_zeiss_demo_003',
        razorpayPaymentId: 'pay_zeiss_demo_003',
        packId: 'creator',
        amount: 19900,
        creditsAdded: 50,
        status: 'paid',
        couponUsed: 'DIWALI30',
        createdAt: new Date(now.getTime() - 1 * 86400000).toISOString(),
      },
    ],
    coupons: [
      {
        _id: genId(),
        code: 'WELCOME50',
        discountPercent: 50,
        maxUse: 100,
        usedCount: 12,
        expiry: new Date(now.getTime() + 180 * 86400000).toISOString(),
        createdAt: now.toISOString(),
      },
      {
        _id: genId(),
        code: 'DIWALI30',
        discountPercent: 30,
        maxUse: 250,
        usedCount: 38,
        expiry: new Date(now.getTime() + 90 * 86400000).toISOString(),
        createdAt: now.toISOString(),
      },
    ],
    batches: [],
    apiKeys: [],
  };
}

function loadLocalDB() {
  if (memoryDB) return memoryDB;
  ensureUploadsDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      memoryDB = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      return memoryDB;
    } catch {
      memoryDB = seedInitialData();
      saveLocalDB();
      return memoryDB;
    }
  }
  memoryDB = seedInitialData();
  saveLocalDB();
  return memoryDB;
}

function saveLocalDB() {
  ensureUploadsDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(memoryDB, null, 2), 'utf8');
}

function toPlain(doc) {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') {
    const obj = doc.toObject();
    obj._id = String(obj._id);
    if (obj.userId) obj.userId = String(obj.userId);
    return obj;
  }
  return { ...doc, _id: String(doc._id) };
}

const store = {
  // USERS
  async findUserById(id) {
    if (isMongoConnected()) return toPlain(await User.findById(id));
    const db = loadLocalDB();
    return toPlain(db.users.find((u) => String(u._id) === String(id)));
  },
  async findUserByEmail(email, { includeSecrets = false } = {}) {
    const clean = email.toLowerCase().trim();
    if (isMongoConnected()) {
      const q = User.findOne({ email: clean });
      if (includeSecrets) {
        q.select('+passwordHash +resetPasswordToken +resetPasswordExpires');
      }
      return toPlain(await q);
    }
    const db = loadLocalDB();
    return toPlain(db.users.find((u) => u.email.toLowerCase() === clean));
  },
  async findUserByResetTokenHash(tokenHash) {
    if (!tokenHash) return null;
    const now = new Date();
    if (isMongoConnected()) {
      const doc = await User.findOne({
        resetPasswordToken: tokenHash,
        resetPasswordExpires: { $gt: now },
      }).select('+passwordHash +resetPasswordToken +resetPasswordExpires');
      return toPlain(doc);
    }
    const db = loadLocalDB();
    const found = db.users.find(
      (u) =>
        u.resetPasswordToken === tokenHash &&
        u.resetPasswordExpires &&
        new Date(u.resetPasswordExpires) > now
    );
    return toPlain(found);
  },
  async findUserByGoogleId(googleId) {
    if (isMongoConnected()) return toPlain(await User.findOne({ googleId }));
    const db = loadLocalDB();
    return toPlain(db.users.find((u) => u.googleId === googleId));
  },
  async findUserByReferralCode(referralCode) {
    if (!referralCode) return null;
    const clean = referralCode.toUpperCase().trim();
    if (isMongoConnected()) return toPlain(await User.findOne({ referralCode: clean }));
    const db = loadLocalDB();
    return toPlain(db.users.find((u) => u.referralCode === clean));
  },
  async createUser(data) {
    if (isMongoConnected()) return toPlain(await User.create(data));
    const db = loadLocalDB();
    const user = {
      _id: genId(),
      googleId: data.googleId || undefined,
      name: data.name,
      email: data.email.toLowerCase().trim(),
      passwordHash: data.passwordHash || '',
      authProvider: data.authProvider || (data.googleId ? 'google' : 'email'),
      emailVerified: Boolean(data.emailVerified),
      resetPasswordToken: null,
      resetPasswordExpires: null,
      lastLoginAt: data.lastLoginAt || new Date().toISOString(),
      avatar: data.avatar || '',
      credits: data.credits ?? 5,
      plan: data.plan || 'free',
      referralCode: data.referralCode,
      referredBy: data.referredBy || null,
      totalImages: 0,
      isAdmin: Boolean(data.isAdmin),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.users.push(user);
    saveLocalDB();
    return toPlain(user);
  },
  async updateUser(id, patch) {
    if (isMongoConnected()) {
      return toPlain(await User.findByIdAndUpdate(id, patch, { new: true }));
    }
    const db = loadLocalDB();
    const idx = db.users.findIndex((u) => String(u._id) === String(id));
    if (idx === -1) return null;
    const current = db.users[idx];
    if (patch.$inc) {
      for (const [k, v] of Object.entries(patch.$inc)) {
        current[k] = (current[k] || 0) + v;
      }
    }
    for (const [k, v] of Object.entries(patch)) {
      if (k !== '$inc') current[k] = v;
    }
    current.updatedAt = new Date().toISOString();
    saveLocalDB();
    return toPlain(current);
  },
  async listUsers() {
    if (isMongoConnected()) return (await User.find().sort({ createdAt: -1 })).map(toPlain);
    const db = loadLocalDB();
    return [...db.users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(toPlain);
  },

  // IMAGES
  async createImage(data) {
    if (isMongoConnected()) return toPlain(await Image.create(data));
    const db = loadLocalDB();
    const img = {
      _id: genId(),
      userId: String(data.userId),
      originalUrl: data.originalUrl,
      processedUrl: data.processedUrl || data.originalUrl,
      previewUrl: data.previewUrl || data.processedUrl || data.originalUrl,
      thumbnailUrl: data.thumbnailUrl || data.previewUrl || data.processedUrl || data.originalUrl,
      inputHash: data.inputHash || '',
      qualityMode: data.qualityMode || 'balanced',
      provider: data.provider || '',
      processingMs: data.processingMs || 0,
      type: data.type || 'upload',
      prompt: data.prompt || '',
      agentSteps: data.agentSteps || [],
      criticFeedback: data.criticFeedback || null,
      width: data.width || 0,
      height: data.height || 0,
      size: data.size || 0,
      format: data.format || 'png',
      isWatermarked: Boolean(data.isWatermarked),
      status: data.status || 'done',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.images.unshift(img);
    saveLocalDB();
    return toPlain(img);
  },
  async findCachedBgRemove(inputHash, qualityMode = 'balanced') {
    if (!inputHash) return null;
    if (isMongoConnected()) {
      return toPlain(
        await Image.findOne({
          inputHash,
          qualityMode,
          type: 'bg-remove',
          status: 'done',
          processedUrl: { $ne: '' },
        }).sort({ createdAt: -1 })
      );
    }
    const db = loadLocalDB();
    return toPlain(
      db.images.find(
        (i) =>
          i.inputHash === inputHash &&
          i.qualityMode === qualityMode &&
          i.type === 'bg-remove' &&
          i.status === 'done' &&
          Boolean(i.processedUrl)
      )
    );
  },
  async findImageById(id) {
    if (isMongoConnected()) return toPlain(await Image.findById(id));
    const db = loadLocalDB();
    return toPlain(db.images.find((i) => String(i._id) === String(id)));
  },
  async updateImage(id, patch) {
    if (isMongoConnected()) return toPlain(await Image.findByIdAndUpdate(id, patch, { new: true }));
    const db = loadLocalDB();
    const idx = db.images.findIndex((i) => String(i._id) === String(id));
    if (idx === -1) return null;
    Object.assign(db.images[idx], patch, { updatedAt: new Date().toISOString() });
    saveLocalDB();
    return toPlain(db.images[idx]);
  },
  async listImagesByUser(userId, filter = {}) {
    if (isMongoConnected()) {
      const q = { userId };
      if (filter.type && filter.type !== 'all') q.type = filter.type;
      return (await Image.find(q).sort({ createdAt: -1 }).limit(100)).map(toPlain);
    }
    const db = loadLocalDB();
    let list = db.images.filter((i) => String(i.userId) === String(userId));
    if (filter.type && filter.type !== 'all') {
      list = list.filter((i) => i.type === filter.type);
    }
    if (filter.search) {
      const s = filter.search.toLowerCase();
      list = list.filter(
        (i) => (i.prompt || '').toLowerCase().includes(s) || (i.type || '').toLowerCase().includes(s)
      );
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(toPlain);
  },
  async deleteImage(id, userId) {
    if (isMongoConnected()) return toPlain(await Image.findOneAndDelete({ _id: id, userId }));
    const db = loadLocalDB();
    const idx = db.images.findIndex((i) => String(i._id) === String(id) && String(i.userId) === String(userId));
    if (idx === -1) return null;
    const [removed] = db.images.splice(idx, 1);
    saveLocalDB();
    return toPlain(removed);
  },
  async listAllImages() {
    if (isMongoConnected()) return (await Image.find().sort({ createdAt: -1 })).map(toPlain);
    return [...loadLocalDB().images].map(toPlain);
  },

  // TRANSACTIONS
  async createTransaction(data) {
    if (isMongoConnected()) return toPlain(await Transaction.create(data));
    const db = loadLocalDB();
    const tx = {
      _id: genId(),
      ...data,
      userId: String(data.userId),
      createdAt: new Date().toISOString(),
    };
    db.transactions.unshift(tx);
    saveLocalDB();
    return toPlain(tx);
  },
  async findTransactionByOrderId(orderId) {
    if (isMongoConnected()) return toPlain(await Transaction.findOne({ razorpayOrderId: orderId }));
    const db = loadLocalDB();
    return toPlain(db.transactions.find((t) => t.razorpayOrderId === orderId));
  },
  async updateTransaction(id, patch) {
    if (isMongoConnected()) return toPlain(await Transaction.findByIdAndUpdate(id, patch, { new: true }));
    const db = loadLocalDB();
    const idx = db.transactions.findIndex((t) => String(t._id) === String(id));
    if (idx === -1) return null;
    Object.assign(db.transactions[idx], patch);
    saveLocalDB();
    return toPlain(db.transactions[idx]);
  },
  async listTransactionsByUser(userId) {
    if (isMongoConnected()) return (await Transaction.find({ userId }).sort({ createdAt: -1 })).map(toPlain);
    const db = loadLocalDB();
    return db.transactions
      .filter((t) => String(t.userId) === String(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(toPlain);
  },
  async listAllTransactions() {
    if (isMongoConnected()) return (await Transaction.find().sort({ createdAt: -1 })).map(toPlain);
    return [...loadLocalDB().transactions].map(toPlain);
  },

  // COUPONS
  async findCouponByCode(code) {
    if (!code) return null;
    const clean = code.toUpperCase().trim();
    if (isMongoConnected()) return toPlain(await Coupon.findOne({ code: clean }));
    const db = loadLocalDB();
    return toPlain(db.coupons.find((c) => c.code === clean));
  },
  async createCoupon(data) {
    if (isMongoConnected()) return toPlain(await Coupon.create(data));
    const db = loadLocalDB();
    const coupon = {
      _id: genId(),
      code: data.code.toUpperCase().trim(),
      discountPercent: Number(data.discountPercent),
      maxUse: Number(data.maxUse || 100),
      usedCount: 0,
      expiry: new Date(data.expiry).toISOString(),
      createdAt: new Date().toISOString(),
    };
    db.coupons.unshift(coupon);
    saveLocalDB();
    return toPlain(coupon);
  },
  async incrementCouponUse(code) {
    const clean = code.toUpperCase().trim();
    if (isMongoConnected()) {
      return toPlain(await Coupon.findOneAndUpdate({ code: clean }, { $inc: { usedCount: 1 } }, { new: true }));
    }
    const db = loadLocalDB();
    const c = db.coupons.find((x) => x.code === clean);
    if (c) {
      c.usedCount = (c.usedCount || 0) + 1;
      saveLocalDB();
    }
    return toPlain(c);
  },
  async listCoupons() {
    if (isMongoConnected()) return (await Coupon.find().sort({ createdAt: -1 })).map(toPlain);
    return [...loadLocalDB().coupons].map(toPlain);
  },

  // BATCHES
  async createBatch(data) {
    if (isMongoConnected()) return toPlain(await Batch.create(data));
    const db = loadLocalDB();
    const batch = {
      _id: genId(),
      ...data,
      userId: String(data.userId),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.batches.unshift(batch);
    saveLocalDB();
    return toPlain(batch);
  },
  async findBatchById(id) {
    if (isMongoConnected()) return toPlain(await Batch.findById(id));
    const db = loadLocalDB();
    return toPlain(db.batches.find((b) => String(b._id) === String(id)));
  },
  async updateBatch(id, patch) {
    if (isMongoConnected()) return toPlain(await Batch.findByIdAndUpdate(id, patch, { new: true }));
    const db = loadLocalDB();
    const idx = db.batches.findIndex((b) => String(b._id) === String(id));
    if (idx === -1) return null;
    Object.assign(db.batches[idx], patch, { updatedAt: new Date().toISOString() });
    saveLocalDB();
    return toPlain(db.batches[idx]);
  },
  async listBatchesByUser(userId) {
    if (isMongoConnected()) return (await Batch.find({ userId }).sort({ createdAt: -1 })).map(toPlain);
    const db = loadLocalDB();
    return db.batches
      .filter((b) => String(b.userId) === String(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(toPlain);
  },

  // API KEYS
  async createApiKey(data) {
    if (isMongoConnected()) return toPlain(await ApiKey.create(data));
    const db = loadLocalDB();
    const key = {
      _id: genId(),
      ...data,
      userId: String(data.userId),
      requestsCount: 0,
      active: true,
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
    };
    db.apiKeys.unshift(key);
    saveLocalDB();
    return toPlain(key);
  },
  async findApiKeyByHash(keyHash) {
    if (isMongoConnected()) return toPlain(await ApiKey.findOne({ keyHash, active: true }));
    const db = loadLocalDB();
    return toPlain(db.apiKeys.find((k) => k.keyHash === keyHash && k.active));
  },
  async listApiKeysByUser(userId) {
    if (isMongoConnected()) return (await ApiKey.find({ userId, active: true }).sort({ createdAt: -1 })).map(toPlain);
    const db = loadLocalDB();
    return db.apiKeys.filter((k) => String(k.userId) === String(userId) && k.active).map(toPlain);
  },
  async touchApiKey(id) {
    if (isMongoConnected()) {
      return toPlain(
        await ApiKey.findByIdAndUpdate(id, { $inc: { requestsCount: 1 }, lastUsedAt: new Date() }, { new: true })
      );
    }
    const db = loadLocalDB();
    const k = db.apiKeys.find((x) => String(x._id) === String(id));
    if (k) {
      k.requestsCount = (k.requestsCount || 0) + 1;
      k.lastUsedAt = new Date().toISOString();
      saveLocalDB();
    }
    return toPlain(k);
  },
};

module.exports = { store, UPLOADS_DIR };
