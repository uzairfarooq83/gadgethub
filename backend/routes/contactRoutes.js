import { Router } from 'express';
import { body } from 'express-validator';
import { sendContact, subscribe } from '../controllers/contactController.js';
import { validate } from '../middleware/validate.js';
import { formLimiter } from '../middleware/rateLimiters.js';

const r = Router();
r.post('/contact', formLimiter, body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Please enter your name'), body('email').trim().isEmail().withMessage('Enter a valid email'),
  body('subject').optional().trim().isLength({ max: 150 }), body('message').trim().isLength({ min: 5, max: 2000 }).withMessage('Please write a message (at least 5 characters)'), validate, sendContact);
r.post('/newsletter', formLimiter, body('email').trim().isEmail().withMessage('Enter a valid email'), validate, subscribe);
export default r;
