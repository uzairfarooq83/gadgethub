import { Router } from 'express';
import { body } from 'express-validator';
import { register, login, adminLogin, logout, me, updateProfile, changePassword } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { PK_PHONE } from '../utils/helpers.js';

const r = Router();
const phone = body('phone').trim().matches(PK_PHONE).withMessage('Enter a valid Pakistani mobile number, e.g. 03XXXXXXXXX');
const pass = (f) => body(f).isLength({ min: 8, max: 72 }).withMessage('Password must be at least 8 characters');

r.post('/register', authLimiter,
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Please enter your full name'),
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail({ gmail_remove_dots: false }),
  phone, pass('password'),
  body('confirmPassword').custom((v, { req }) => v === req.body.password).withMessage('Passwords do not match'),
  validate, register);
r.post('/login', authLimiter, body('email').isEmail().withMessage('Enter a valid email'), body('password').notEmpty().withMessage('Password is required'), validate, login);
r.post('/admin/login', authLimiter, body('email').isEmail().withMessage('Enter a valid email'), body('password').notEmpty().withMessage('Password is required'), validate, adminLogin);
r.post('/logout', logout);
r.get('/me', protect, me);
r.put('/profile', protect, body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Please enter your full name'), phone, validate, updateProfile);
r.put('/password', protect, authLimiter, body('currentPassword').notEmpty().withMessage('Current password is required'), pass('newPassword'),
  body('confirmPassword').custom((v, { req }) => v === req.body.newPassword).withMessage('Passwords do not match'), validate, changePassword);
export default r;
