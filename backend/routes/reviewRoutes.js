import { Router } from 'express';
import { body } from 'express-validator';
import { getReviews, latestReviews, canReview, addReview, adminReviews, toggleReview, deleteReview } from '../controllers/reviewController.js';
import { admin, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const r = Router();
r.get('/latest', latestReviews);
r.get('/admin/all', admin, adminReviews);
r.put('/admin/:id/toggle', admin, toggleReview);
r.delete('/admin/:id', admin, deleteReview);
r.get('/:productId', getReviews);
r.get('/:productId/can-review', protect, canReview);
r.post('/:productId', protect, body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1 to 5'), body('comment').trim().isLength({ min: 3, max: 1000 }).withMessage('Please write a short review'), validate, addReview);
export default r;
