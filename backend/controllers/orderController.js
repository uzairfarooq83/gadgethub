import Order from '../models/Order.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isId } from '../utils/helpers.js';
import { createOrder, quoteOrder, cancelOrder } from '../services/orderService.js';

const isOwnCloudinary = (u) => typeof u === 'string' && /^https:\/\/res\.cloudinary\.com\//.test(u);

export const quote = asyncHandler(async (req, res) => res.json({ success: true, quote: await quoteOrder(req.body.items || []) }));

export const placeOrder = asyncHandler(async (req, res) => {
  const { items, shippingAddress, paymentMethod, transactionId, paymentScreenshot, fromCart } = req.body;
  if (paymentMethod === 'EASYPAISA' && !isOwnCloudinary(paymentScreenshot?.url)) throw new AppError('Please upload your payment screenshot.', 400);
  // Only whitelisted fields are accepted. Prices/totals sent by the client are ignored entirely.
  const order = await createOrder(req.user, {
    items, paymentMethod, fromCart: !!fromCart,
    transactionId: transactionId?.trim(),
    paymentScreenshot: paymentScreenshot && { url: paymentScreenshot.url, publicId: paymentScreenshot.publicId },
    shippingAddress: ['fullName', 'phone', 'email', 'city', 'address', 'instructions'].reduce((a, k) => ({ ...a, [k]: String(shippingAddress?.[k] ?? '').trim() }), {}),
  });
  res.status(201).json({ success: true, order });
});

export const myOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ success: true, orders });
});

export const getOrder = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) throw new AppError('Order not found.', 404);
  const order = await Order.findById(req.params.id).lean();
  // 404 (not 403) so order IDs of other customers cannot be probed
  if (!order || (String(order.user) !== String(req.user._id) && req.user.role !== 'admin')) throw new AppError('Order not found.', 404);
  res.json({ success: true, order });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);
  if (!['Pending', 'Confirmed'].includes(order.orderStatus)) throw new AppError('This order is already being processed and can no longer be cancelled online. Please contact us.', 400);
  if (order.paymentStatus === 'Paid') throw new AppError('This order is already paid. Please contact us to cancel and arrange a refund.', 400);
  res.json({ success: true, order: await cancelOrder(order, 'customer', 'Cancelled by customer') });
});

export const resubmitProof = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);
  if (order.paymentMethod !== 'EASYPAISA' || !['Rejected', 'Awaiting Verification'].includes(order.paymentStatus) || order.orderStatus === 'Cancelled')
    throw new AppError('Payment proof cannot be updated for this order.', 400);
  const { transactionId, paymentScreenshot } = req.body;
  if (!isOwnCloudinary(paymentScreenshot?.url)) throw new AppError('Please upload your payment screenshot.', 400);
  if (await Order.findOne({ transactionId, _id: { $ne: order._id }, orderStatus: { $ne: 'Cancelled' } })) throw new AppError('This transaction ID has already been used for another order.', 409);
  order.transactionId = transactionId.trim();
  order.paymentScreenshot = { url: paymentScreenshot.url, publicId: paymentScreenshot.publicId };
  order.paymentStatus = 'Awaiting Verification';
  order.history.push({ type: 'payment', status: 'Awaiting Verification', note: 'New payment proof submitted', by: 'customer' });
  await order.save();
  res.json({ success: true, order });
});
