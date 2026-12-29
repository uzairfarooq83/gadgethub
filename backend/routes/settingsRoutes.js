import { Router } from 'express';
import { body } from 'express-validator';
import { getSettings, updateSettings } from '../controllers/settingsController.js';
import { admin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const r = Router();
r.get('/', getSettings);
r.put('/', admin,
  body('deliveryCharge').optional().isFloat({ min: 0 }).withMessage('Delivery charge must be 0 or more'),
  body('freeDeliveryThreshold').optional().isFloat({ min: 0 }).withMessage('Free delivery threshold must be 0 or more'),
  body('lowStockThreshold').optional().isInt({ min: 0 }).withMessage('Low stock threshold must be 0 or more'),
  body('contactEmail').optional().isEmail().withMessage('Enter a valid contact email'), validate, updateSettings);
export default r;
