import Review from '../models/Review.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parsePage } from '../utils/helpers.js';

const refreshRating = async (productId) => {
  const rs = await Review.find({ product: productId, isHidden: false }).select('rating').lean();
  const avg = rs.length ? rs.reduce((t, r) => t + r.rating, 0) / rs.length : 0;
  await Product.updateOne({ _id: productId }, { ratingAvg: Math.round(avg * 10) / 10, numReviews: rs.length });
};
const hasDelivered = (userId, productId) => Order.exists({ user: userId, orderStatus: 'Delivered', 'orderItems.product': productId });

export const getReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ product: req.params.productId, isHidden: false }).populate('user', 'name').sort({ createdAt: -1 }).limit(50).lean();
  res.json({ success: true, reviews: reviews.map((r) => ({ ...r, user: { name: r.user?.name?.split(' ')[0] || 'Customer' } })) });
});

export const latestReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ isHidden: false, rating: { $gte: 4 } }).populate('user', 'name').populate('product', 'name slug').sort({ createdAt: -1 }).limit(6).lean();
  res.json({ success: true, reviews: reviews.map((r) => ({ ...r, user: { name: r.user?.name || 'Customer' } })) });
});

export const canReview = asyncHandler(async (req, res) => {
  const [delivered, reviewed] = await Promise.all([hasDelivered(req.user._id, req.params.productId), Review.exists({ user: req.user._id, product: req.params.productId })]);
  res.json({ success: true, canReview: !!delivered && !reviewed, hasReviewed: !!reviewed });
});

export const addReview = asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId }))) throw new AppError('Product not found.', 404);
  if (!(await hasDelivered(req.user._id, req.params.productId))) throw new AppError('Only customers who have received this product can review it.', 403);
  if (await Review.exists({ user: req.user._id, product: req.params.productId })) throw new AppError('You have already reviewed this product.', 409);
  const review = await Review.create({ user: req.user._id, product: req.params.productId, rating: req.body.rating, comment: req.body.comment, isVerifiedPurchase: true });
  await refreshRating(review.product);
  res.status(201).json({ success: true, review });
});

// ---- admin moderation ----
export const adminReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 20);
  const [reviews, total] = await Promise.all([
    Review.find().populate('user', 'name email').populate('product', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Review.countDocuments(),
  ]);
  res.json({ success: true, reviews, total, page, pages: Math.ceil(total / limit) });
});
export const toggleReview = asyncHandler(async (req, res) => {
  const r = await Review.findById(req.params.id);
  if (!r) throw new AppError('Review not found.', 404);
  r.isHidden = !r.isHidden; await r.save(); await refreshRating(r.product);
  res.json({ success: true, review: r });
});
export const deleteReview = asyncHandler(async (req, res) => {
  const r = await Review.findByIdAndDelete(req.params.id);
  if (!r) throw new AppError('Review not found.', 404);
  await refreshRating(r.product);
  res.json({ success: true, message: 'Review deleted.' });
});
