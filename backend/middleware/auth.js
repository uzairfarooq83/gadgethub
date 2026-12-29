import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { COOKIE_NAME, verifyToken } from '../utils/token.js';

const loadUser = async (req) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    const { id } = verifyToken(token);
    return await User.findById(id); // role always comes from the database, never from the client
  } catch { return null; }
};

export const protect = asyncHandler(async (req, res, next) => {
  const user = await loadUser(req);
  if (!user) throw new AppError('Please log in to continue.', 401);
  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, res, next) => {
  req.user = await loadUser(req);
  next();
});

// Every admin endpoint chains protect -> adminOnly independently.
export const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') return next(new AppError('Access denied. Admin only.', 403));
  next();
};
export const admin = [protect, adminOnly];
