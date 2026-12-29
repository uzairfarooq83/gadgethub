import { Router } from 'express';
import { body } from 'express-validator';
import { dashboard, analytics, listOrders, getOrder, updateOrderStatus, updatePayment, customers, messages } from '../controllers/adminController.js';
import { adminListProducts } from '../controllers/productController.js';
import { adminCategories } from '../controllers/categoryController.js';
import { admin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ORDER_STATUSES } from '../models/Order.js';

const r = Router();
r.use(admin); // every route below independently requires a valid session AND the admin role
r.get('/dashboard', dashboard);
r.get('/analytics', analytics);
r.get('/orders', listOrders);
r.get('/orders/:id', getOrder);
r.put('/orders/:id/status', body('status').isIn(ORDER_STATUSES).withMessage('Invalid order status'), validate, updateOrderStatus);
r.put('/orders/:id/payment', body('action').isIn(['approve', 'reject', 'refund']).withMessage('Invalid payment action'), validate, updatePayment);
r.get('/customers', customers);
r.get('/messages', messages);
r.get('/products', adminListProducts);
r.get('/categories', adminCategories);
export default r;
