import { Router } from 'express';
import { body } from 'express-validator';
import { getWishlist, addWishlist, removeWishlist } from '../controllers/wishlistController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const r = Router();
r.use(protect);
r.get('/', getWishlist);
r.post('/', body('productId').isMongoId().withMessage('Invalid product'), validate, addWishlist);
r.delete('/:productId', removeWishlist);
export default r;
