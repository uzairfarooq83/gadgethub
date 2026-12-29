import { Router } from 'express';
import { body } from 'express-validator';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../controllers/categoryController.js';
import { admin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const r = Router();
const rules = (create) => [(create ? body('name') : body('name').optional()).trim().isLength({ min: 2, max: 60 }).withMessage('Category name is required'), validate];
r.get('/', getCategories);
r.post('/', admin, rules(true), createCategory);
r.put('/:id', admin, rules(false), updateCategory);
r.delete('/:id', admin, deleteCategory);
export default r;
