async function sendWelcomeEmail(user) {
  console.log(`[Email] Welcome email queued for ${user.email} (5 free studio credits granted)`);
  return { queued: true };
}

async function sendPaymentReceipt(user, transaction) {
  console.log(
    `[Email] Receipt queued for ${user.email} — ₹${(transaction.amount / 100).toFixed(2)} for +${transaction.creditsAdded} credits`
  );
  return { queued: true };
}

async function sendPasswordResetEmail(user, resetToken) {
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;
  console.log(`[Email] Password reset requested for ${user.email}`);
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[Email Dev] Reset URL: ${resetUrl}`);
  }
  return { queued: true, resetUrl };
}

module.exports = { sendWelcomeEmail, sendPaymentReceipt, sendPasswordResetEmail };
