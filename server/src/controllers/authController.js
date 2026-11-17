import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { seedDefaultCategories } from '../models/Category.js';
import { signToken } from '../utils/jwt.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { sendVerificationCode, sendPasswordResetCode, sendWelcomeEmail, isMailerConfigured } from '../services/mailer.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function issueVerificationCode(user) {
  const code = generateCode();
  user.verificationCodeHash = await bcrypt.hash(code, 10);
  user.verificationExpires = new Date(Date.now() + CODE_TTL_MS);
  user.verificationAttempts = 0;
  user.verificationSentAt = new Date();
  await user.save();
  let devCode;
  try {
    const { delivered } = await sendVerificationCode(user.email, user.name, code);
    if (!delivered) devCode = code;
  } catch (err) {
    console.error(`[auth] Could not send verification email to ${user.email}: ${err.message}`);
    devCode = code; // surface locally so signup is never blocked by mail failures
  }
  return devCode;
}

function toSessionUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    settings: user.settings,
    createdAt: user.createdAt,
  };
}

// Welcome email is sent exactly once per account — on first verified login or
// when the account is created (email verification completes signup). Fire-and-
// forget: a mail failure must never block or fail the auth response.
function maybeSendWelcomeEmail(user) {
  if (user.welcomeEmailSentAt) return;
  user.welcomeEmailSentAt = new Date();
  user.save().catch(() => {});
  sendWelcomeEmail(user.email, user.name).catch((err) => {
    console.error(`[auth] Could not send welcome email to ${user.email}: ${err.message}`);
  });
}

async function findUserByEmail(email) {
  return User.findOne({ email: String(email).toLowerCase().trim() });
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Name is required (at least 2 characters)');
  }
  if (!email || !EMAIL_RE.test(email)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'A valid email is required');
  }
  if (!password || typeof password !== 'string' || password.length < 8) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Password must be at least 8 characters');
  }
  const existing = await findUserByEmail(email);
  if (existing) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name: name.trim(), email, passwordHash });
  await seedDefaultCategories(user.id);
  const devCode = await issueVerificationCode(user);
  res.status(201).json({
    success: true,
    data: {
      needsVerification: true,
      email: user.email,
      ...(devCode !== undefined && !isMailerConfigured() ? { devCode } : {}),
    },
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { email, code } = req.body || {};
  if (!email || !code || typeof code !== 'string') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Email and code are required');
  }
  const user = await findUserByEmail(email);
  if (!user || !user.verificationCodeHash) {
    throw new ApiError(400, 'INVALID_CODE', 'This code is not valid. Request a new one.');
  }
  if (user.verificationAttempts >= MAX_CODE_ATTEMPTS) {
    throw new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Too many wrong attempts. Request a new code.');
  }
  if (user.verificationExpires && user.verificationExpires.getTime() < Date.now()) {
    throw new ApiError(400, 'CODE_EXPIRED', 'This code has expired. Request a new one.');
  }
  const matches = await bcrypt.compare(code.trim(), user.verificationCodeHash);
  if (!matches) {
    user.verificationAttempts += 1;
    await user.save();
    throw new ApiError(400, 'INVALID_CODE', 'That code is incorrect. Please try again.');
  }
  user.isVerified = true;
  user.verificationCodeHash = null;
  user.verificationExpires = null;
  user.verificationAttempts = 0;
  await user.save();
  maybeSendWelcomeEmail(user);
  res.json({ success: true, data: { token: signToken(user.id), user: toSessionUser(user) } });
});

export const resendCode = asyncHandler(async (req, res) => {
  const { email } = req.body || {};
  if (!email || !EMAIL_RE.test(email)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'A valid email is required');
  }
  const user = await findUserByEmail(email);
  if (!user || user.isVerified) {
    // Do not reveal whether the account exists / is already verified
    return res.json({ success: true, data: { resent: true } });
  }
  const lastSent = user.verificationSentAt ? user.verificationSentAt.getTime() : 0;
  if (Date.now() - lastSent < RESEND_COOLDOWN_MS) {
    throw new ApiError(429, 'RESEND_COOLDOWN', 'Please wait a minute before requesting another code.');
  }
  const devCode = await issueVerificationCode(user);
  res.json({
    success: true,
    data: { resent: true, ...(devCode !== undefined && !isMailerConfigured() ? { devCode } : {}) },
  });
});

async function issueResetCode(user) {
  const code = generateCode();
  user.resetCodeHash = await bcrypt.hash(code, 10);
  user.resetExpires = new Date(Date.now() + CODE_TTL_MS);
  user.resetAttempts = 0;
  user.resetSentAt = new Date();
  await user.save();
  let devCode;
  try {
    const { delivered } = await sendPasswordResetCode(user.email, user.name, code);
    if (!delivered) devCode = code;
  } catch (err) {
    console.error(`[auth] Could not send password reset email to ${user.email}: ${err.message}`);
    devCode = code; // surface locally so the flow is never blocked by mail failures
  }
  return devCode;
}

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body || {};
  if (!email || !EMAIL_RE.test(email)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'A valid email is required');
  }
  const user = await findUserByEmail(email);
  let devCode;
  if (user) {
    const lastSent = user.resetSentAt ? user.resetSentAt.getTime() : 0;
    if (Date.now() - lastSent < RESEND_COOLDOWN_MS) {
      throw new ApiError(429, 'RESEND_COOLDOWN', 'Please wait a minute before requesting another code.');
    }
    devCode = await issueResetCode(user);
  }
  // Always the same response shape — never reveal whether the account exists
  res.json({
    success: true,
    data: { sent: true, ...(devCode !== undefined && !isMailerConfigured() ? { devCode } : {}) },
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, code, newPassword } = req.body || {};
  if (!email || !code || typeof code !== 'string' || !newPassword || typeof newPassword !== 'string' || newPassword.length < 8) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Email, code and a new password of at least 8 characters are required');
  }
  const user = await findUserByEmail(email);
  if (!user || !user.resetCodeHash) {
    throw new ApiError(400, 'INVALID_CODE', 'This code is not valid. Request a new one.');
  }
  if (user.resetAttempts >= MAX_CODE_ATTEMPTS) {
    throw new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Too many wrong attempts. Request a new code.');
  }
  if (user.resetExpires && user.resetExpires.getTime() < Date.now()) {
    throw new ApiError(400, 'CODE_EXPIRED', 'This code has expired. Request a new one.');
  }
  const matches = await bcrypt.compare(code.trim(), user.resetCodeHash);
  if (!matches) {
    user.resetAttempts += 1;
    await user.save();
    throw new ApiError(400, 'INVALID_CODE', 'That code is incorrect. Please try again.');
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.resetCodeHash = null;
  user.resetExpires = null;
  user.resetAttempts = 0;
  // Proving ownership of the mailbox also proves the account, so verify it
  user.isVerified = true;
  user.verificationCodeHash = null;
  user.verificationExpires = null;
  user.verificationAttempts = 0;
  await user.save();
  res.json({ success: true, data: { token: signToken(user.id), user: toSessionUser(user) } });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Email and password are required');
  }
  const user = await findUserByEmail(email);
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  if (!user.isVerified) {
    throw new ApiError(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email first — check your inbox for the 6-digit code.');
  }
  maybeSendWelcomeEmail(user);
  res.json({ success: true, data: { token: signToken(user.id), user: toSessionUser(user) } });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: toSessionUser(req.user) } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body || {};
  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Name must be at least 2 characters');
    }
    req.user.name = name.trim();
  }
  await req.user.save();
  res.json({ success: true, data: { user: toSessionUser(req.user) } });
});
