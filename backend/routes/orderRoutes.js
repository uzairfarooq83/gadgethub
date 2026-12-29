import { Router } from 'express';
import { body } from 'express-validator';
import { quote, placeOrder, myOrders, getOrder, cancelMyOrder, resubmitProof } from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { PK_PHONE } from '../utils/helpers.js';

const r = Router();
r.use(protect);
const itemRules = [body('items').isArray({ min: 1, max: 50 }).withMessage('Your order has no items'), body('items.*.productId').isMongoId().withMessage('Invalid product'), body('items.*.quantity').isInt({ min: 1, max: 99 }).withMessage('Invalid quantity')];
r.post('/quote', itemRules, validate, quote);
r.post('/', itemRules,
  body('shippingAddress.fullName').trim().isLength({ min: 2 }).withMessage('Full name is required'),
  body('shippingAddress.phone').trim().matches(PK_PHONE).withMessage('Enter a valid Pakistani mobile number'),
  body('shippingAddress.email').trim().isEmail().withMessage('Enter a valid email'),
  body('shippingAddress.city').trim().notEmpty().withMessage('City is required'),
  body('shippingAddress.address').trim().isLength({ min: 10 }).withMessage('Please enter your complete delivery address'),
  body('paymentMethod').isIn(['EASYPAISA', 'COD']).withMessage('Choose a payment method'),
  body('transactionId').if(body('paymentMethod').equals('EASYPAISA')).trim().matches(/^[A-Za-z0-9-]{6,30}$/).withMessage('Enter a valid Easypaisa transaction ID'),
  validate, placeOrder);
r.get('/my-orders', myOrders);
r.put('/:id/cancel', cancelMyOrder);
r.put('/:id/payment-proof', body('transactionId').trim().matches(/^[A-Za-z0-9-]{6,30}$/).withMessage('Enter a valid Easypaisa transaction ID'), validate, resubmitProof);
r.get('/:id', getOrder);
export default r;
