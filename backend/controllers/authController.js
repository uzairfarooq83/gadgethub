import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendToken, clearToken } from '../utils/token.js';

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, createdAt: u.createdAt });

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (await User.findOne({ email: String(email).toLowerCase() })) throw new AppError('An account with this email already exists.', 409);
  // role is NEVER read from the request: every public registration is a customer
  const user = await User.create({ name, email, phone, password, role: 'customer' });
  sendToken(res, user, false);
  res.status(201).json({ success: true, user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new AppError('Invalid email or password.', 401);
  sendToken(res, user, !!rememberMe);
  res.json({ success: true, user: publicUser(user) });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  // identical message for wrong password and non-admin so the endpoint reveals nothing
  if (!user || user.role !== 'admin' || !(await user.matchPassword(password))) throw new AppError('Invalid admin credentials.', 401);
  sendToken(res, user, false);
  res.json({ success: true, user: publicUser(user) });
});

export const logout = (req, res) => { clearToken(res); res.json({ success: true, message: 'Logged out.' }); };
export const me = (req, res) => res.json({ success: true, user: publicUser(req.user) });

export const updateProfile = asyncHandler(async (req, res) => {
  req.user.name = req.body.name;
  req.user.phone = req.body.phone;
  await req.user.save();
  res.json({ success: true, user: publicUser(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(req.body.currentPassword))) throw new AppError('Current password is incorrect.', 400);
  user.password = req.body.newPassword;
  await user.save();
  res.json({ success: true, message: 'Password updated.' });
});
