import { asyncHandler } from '../utils/apiError.js';
import { verifyToken } from '../utils/jwt.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';

export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication token is required');
  }
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'INVALID_TOKEN', 'Session expired or token is invalid. Please sign in again.');
  }
  const user = await User.findById(payload.sub).select('-passwordHash');
  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Account no longer exists');
  }
  req.user = user;
  next();
});
