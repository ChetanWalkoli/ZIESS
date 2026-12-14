const { store } = require('../config/localStore');

async function hasEnoughCredits(userId, required = 1) {
  const user = await store.findUserById(userId);
  if (!user) return { ok: false, credits: 0 };
  return { ok: (user.credits || 0) >= required, credits: user.credits || 0, user };
}

async function deductCredits(userId, amount = 1) {
  const check = await hasEnoughCredits(userId, amount);
  if (!check.ok) {
    const err = new Error(`Insufficient credits. Required ${amount}, available ${check.credits}.`);
    err.statusCode = 402;
    throw err;
  }
  const updated = await store.updateUser(userId, {
    $inc: { credits: -amount, totalImages: 1 },
  });
  return updated;
}

async function addCredits(userId, amount, planOverride = null) {
  const patch = { $inc: { credits: Number(amount) } };
  if (planOverride) patch.plan = planOverride;
  return store.updateUser(userId, patch);
}

module.exports = { hasEnoughCredits, deductCredits, addCredits };
