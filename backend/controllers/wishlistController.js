import User from '../models/User.js';
import Product from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { attachPricing } from '../services/pricingService.js';

const respond = async (res, userId) => {
  const user = await User.findById(userId).lean();
  const docs = await Product.find({ _id: { $in: user.wishlist }, isActive: true }).populate('category', 'name slug').lean();
  res.json({ success: true, items: await attachPricing(docs), ids: user.wishlist.map(String) });
};
export const getWishlist = asyncHandler(async (req, res) => respond(res, req.user._id));
export const addWishlist = asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.body.productId, isActive: true }))) throw new AppError('Product not found.', 404);
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: req.body.productId } });
  await respond(res, req.user._id);
});
export const removeWishlist = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: req.params.productId } });
  await respond(res, req.user._id);
});
