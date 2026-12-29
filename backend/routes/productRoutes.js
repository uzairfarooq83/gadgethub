import { Router } from 'express';
import { body } from 'express-validator';
import { getProducts, getBrands, getProduct, getRelated, quote, createProduct, updateProduct, updateStock, deleteProduct } from '../controllers/productController.js';
import { admin, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const r = Router();
const rules = (create) => {
  const opt = (c) => (create ? c : c.optional());
  return [
    opt(body('name').trim().isLength({ min: 2, max: 140 })).withMessage('Product name is required'),
    opt(body('description').trim().isLength({ min: 5, max: 4000 })).withMessage('Description is required'),
    opt(body('brand').trim().isLength({ min: 1, max: 60 })).withMessage('Brand is required'),
    opt(body('category').isMongoId()).withMessage('Select a valid category'),
    opt(body('originalPrice').isFloat({ gt: 0 })).withMessage('Price must be greater than 0'),
    body('individualDiscountPercentage').optional().isFloat({ min: 0, max: 100 }).withMessage('Discount must be between 0 and 100'),
    opt(body('stock').isInt({ min: 0 })).withMessage('Stock must be 0 or more'),
    body('images').optional().isArray({ max: 8 }).withMessage('Up to 8 images allowed'),
    body('specifications').optional().isArray({ max: 30 }),
    validate,
  ];
};

r.get('/', getProducts);
r.get('/brands', getBrands);
r.post('/quote', quote);
r.get('/:id/related', getRelated);
r.get('/:id', optionalAuth, getProduct);
r.post('/', admin, rules(true), createProduct);
r.put('/:id', admin, rules(false), updateProduct);
r.patch('/:id/stock', admin, body('stock').isInt({ min: 0 }).withMessage('Stock must be 0 or more'), validate, updateStock);
r.delete('/:id', admin, deleteProduct);
export default r;
