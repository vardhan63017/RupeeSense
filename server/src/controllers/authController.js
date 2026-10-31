import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { seedDefaultCategories } from '../models/Category.js';
import { signToken } from '../utils/jwt.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toSessionUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    settings: user.settings,
    createdAt: user.createdAt,
  };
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
  res.status(201).json({
    success: true,
    data: { token: signToken(user.id), user: toSessionUser(user) },
  });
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
