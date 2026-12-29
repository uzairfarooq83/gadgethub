import { Router } from 'express';
import { body } from 'express-validator';
import { getCart, addToCart, updateCartItem, removeCartItem, clearCart, mergeCart } from '../controllers/cartController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const r = Router();
r.use(protect);
r.get('/', getCart);
r.post('/', body('productId').isMongoId().withMessage('Invalid product'), body('quantity').optional().isInt({ min: 1, max: 99 }), validate, addToCart);
r.post('/merge', mergeCart);
r.put('/:itemId', body('quantity').isInt({ min: 1, max: 99 }).withMessage('Invalid quantity'), validate, updateCartItem);
r.delete('/', clearCart);
r.delete('/:itemId', removeCartItem);
export default r;
