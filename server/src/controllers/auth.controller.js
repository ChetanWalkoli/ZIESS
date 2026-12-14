const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { OAuth2Client } = require('google-auth-library');
const { store } = require('../config/localStore');
const { generateToken } = require('../utils/generateToken');
const { generateReferral } = require('../utils/generateReferral');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../services/email.service');

const googleClient = process.env.GOOGLE_CLIENT_ID?.trim()
  ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID.trim())
  : null;

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .regex(/[A-Za-z]/, 'Password must contain at least 1 letter.')
  .regex(/[0-9]/, 'Password must contain at least 1 number.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: passwordSchema,
  referralCode: z.string().trim().optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

const resetSchema = z.object({
  token: z.string().min(10, 'Invalid or missing reset token.'),
  newPassword: passwordSchema,
});

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, resetPasswordToken, resetPasswordExpires, __v, ...safe } = user;
  return {
    id: String(safe._id),
    ...safe,
  };
}

async function googleAuth(req, res, next) {
  try {
    const { idToken, demo, email, name, referralCode } = req.body || {};

    let googleId;
    let userEmail;
    let userName;
    let avatar = '';

    if (idToken && googleClient) {
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID.trim(),
      });
      const payload = ticket.getPayload();
      googleId = payload.sub;
      userEmail = payload.email;
      userName = payload.name || payload.email.split('@')[0];
      avatar = payload.picture || '';
    } else if (demo || !googleClient) {
      userEmail = (email || 'demo@zeiss.studio').toLowerCase().trim();
      userName = name || (userEmail === 'demo@zeiss.studio' ? 'Aarav Sharma' : userEmail.split('@')[0]);
      googleId = `dev-google-${userEmail}`;
    } else {
      return res.status(400).json({ error: 'Google ID token is required.' });
    }

    let user =
      (await store.findUserByGoogleId(googleId)) ||
      (await store.findUserByEmail(userEmail, { includeSecrets: true }));
    let isNew = false;

    if (!user) {
      isNew = true;
      let referrer = null;
      if (referralCode) {
        referrer = await store.findUserByReferralCode(referralCode);
      }

      user = await store.createUser({
        googleId,
        name: userName,
        email: userEmail,
        avatar,
        authProvider: 'google',
        emailVerified: true,
        credits: referrer ? 8 : 5,
        plan: 'free',
        referralCode: generateReferral(userName),
        referredBy: referrer ? referrer._id : null,
        lastLoginAt: new Date(),
        isAdmin: userEmail === 'demo@zeiss.studio',
      });

      if (referrer) {
        await store.updateUser(referrer._id, { $inc: { credits: 3 } });
      }
      await sendWelcomeEmail(user);
    } else {
      // Link googleId if user previously registered via email
      const patch = { lastLoginAt: new Date() };
      if (!user.googleId) {
        patch.googleId = googleId;
        patch.authProvider = user.passwordHash ? 'both' : 'google';
      }
      if (!user.emailVerified) patch.emailVerified = true;
      user = await store.updateUser(user._id, patch);
    }

    const token = generateToken(user);
    res.json({ token, user: sanitizeUser(user), isNew });
  } catch (err) {
    next(err);
  }
}

async function register(req, res, next) {
  try {
    const parsed = registerSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid registration details.',
      });
    }

    const { name, email, password, referralCode } = parsed.data;
    const cleanEmail = email.toLowerCase().trim();
    const existing = await store.findUserByEmail(cleanEmail, { includeSecrets: true });

    if (existing) {
      // Account linking: Google-only user adding an email password
      if (existing.googleId && !existing.passwordHash) {
        const passwordHash = await bcrypt.hash(password, 12);
        const linked = await store.updateUser(existing._id, {
          passwordHash,
          authProvider: 'both',
          name: existing.name || name,
          lastLoginAt: new Date(),
        });
        const token = generateToken(linked);
        return res.status(200).json({
          token,
          user: sanitizeUser(linked),
          linked: true,
        });
      }

      return res.status(409).json({
        error: 'Email already registered. Please login.',
      });
    }

    const referrer = referralCode ? await store.findUserByReferralCode(referralCode) : null;
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await store.createUser({
      name,
      email: cleanEmail,
      passwordHash,
      authProvider: 'email',
      emailVerified: false,
      credits: referrer ? 8 : 5,
      plan: 'free',
      referralCode: generateReferral(name),
      referredBy: referrer ? referrer._id : null,
      lastLoginAt: new Date(),
      isAdmin: false,
    });

    if (referrer) {
      await store.updateUser(referrer._id, { $inc: { credits: 3 } });
    }
    await sendWelcomeEmail(user);

    const token = generateToken(user);
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Email and password are required.',
      });
    }

    const { email, password } = parsed.data;
    const user = await store.findUserByEmail(email, { includeSecrets: true });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.passwordHash) {
      return res.status(400).json({
        error:
          'This account uses Google Login. Please login with Google or set password via Forgot Password.',
      });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const updated = await store.updateUser(user._id, { lastLoginAt: new Date() });
    const token = generateToken(updated || user);
    res.json({ token, user: sanitizeUser(updated || user) });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const parsed = forgotSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Valid email is required.' });
    }

    const { email } = parsed.data;
    const user = await store.findUserByEmail(email, { includeSecrets: true });
    let devToken;

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await store.updateUser(user._id, {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: expires,
      });

      await sendPasswordResetEmail(user, rawToken);
      if (process.env.NODE_ENV !== 'production') {
        devToken = rawToken;
      }
    }

    const responsePayload = {
      message: 'If email exists, reset link sent',
    };
    if (devToken && process.env.NODE_ENV !== 'production') {
      responsePayload.devToken = devToken;
    }

    res.json(responsePayload);
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const parsed = resetSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid reset token or password.',
      });
    }

    const { token, newPassword } = parsed.data;
    const hashedToken = crypto.createHash('sha256').update(token.trim()).digest('hex');
    const user = await store.findUserByResetTokenHash(hashedToken);

    if (!user) {
      return res.status(400).json({ error: 'Reset link is invalid or has expired.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const nextProvider = user.googleId ? 'both' : 'email';

    await store.updateUser(user._id, {
      passwordHash,
      authProvider: nextProvider,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });

    res.json({ ok: true, message: 'Password reset successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

async function logout(req, res) {
  res.json({ ok: true, message: 'Signed out cleanly.' });
}

async function createApiKey(req, res, next) {
  try {
    const name = (req.body?.name || 'Default API Key').trim();
    const rawKey = `zs_live_${crypto.randomBytes(20).toString('hex')}`;
    const keyPrefix = `${rawKey.slice(0, 14)}...${rawKey.slice(-4)}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

    const record = await store.createApiKey({
      userId: req.user._id,
      name,
      keyPrefix,
      keyHash,
    });

    res.status(201).json({
      apiKey: rawKey,
      record: {
        _id: record._id,
        name: record.name,
        keyPrefix: record.keyPrefix,
        requestsCount: record.requestsCount,
        createdAt: record.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listApiKeys(req, res, next) {
  try {
    const keys = await store.listApiKeysByUser(req.user._id);
    res.json({
      keys: keys.map((k) => ({
        _id: k._id,
        name: k.name,
        keyPrefix: k.keyPrefix,
        requestsCount: k.requestsCount,
        lastUsedAt: k.lastUsedAt,
        createdAt: k.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  googleAuth,
  register,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  logout,
  createApiKey,
  listApiKeys,
};
