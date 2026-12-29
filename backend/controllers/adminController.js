import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import Message from '../models/Message.js';
import StoreSettings from '../models/StoreSettings.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, isId, parsePage } from '../utils/helpers.js';
import { cancelOrder } from '../services/orderService.js';

const REVENUE = { paymentStatus: 'Paid', orderStatus: { $ne: 'Cancelled' } };

export const dashboard = asyncHandler(async (req, res) => {
  const settings = await StoreSettings.get();
  const low = { stock: { $lte: settings.lowStockThreshold }, isActive: true };
  const [totalProducts, totalOrders, totalCustomers, rev, pendingOrders, deliveredOrders, pendingPayments, lowStockCount, recentOrders, lowStockProducts] = await Promise.all([
    Product.countDocuments(),
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Order.aggregate([{ $match: REVENUE }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
    Order.countDocuments({ orderStatus: 'Pending' }),
    Order.countDocuments({ orderStatus: 'Delivered' }),
    Order.countDocuments({ paymentStatus: { $in: ['Pending', 'Awaiting Verification'] }, orderStatus: { $ne: 'Cancelled' } }),
    Product.countDocuments(low),
    Order.find().sort({ createdAt: -1 }).limit(8).lean(),
    Product.find(low).sort({ stock: 1 }).limit(8).select('name stock images brand').lean(),
  ]);
  res.json({
    success: true,
    stats: { totalProducts, totalOrders, totalCustomers, totalRevenue: rev[0]?.total || 0, pendingOrders, deliveredOrders, pendingPayments, lowStockCount },
    recentOrders, lowStockProducts, lowStockThreshold: settings.lowStockThreshold,
  });
});

export const analytics = asyncHandler(async (req, res) => {
  const since = new Date(); since.setMonth(since.getMonth() - 11, 1); since.setHours(0, 0, 0, 0);
  const day30 = new Date(Date.now() - 29 * 864e5); day30.setHours(0, 0, 0, 0);
  // Order volume for a small store is modest, so grouping in JS keeps the code portable and easy to audit.
  const [orders, allItems, prodCats, cats] = await Promise.all([
    Order.find({ createdAt: { $gte: since }, orderStatus: { $ne: 'Cancelled' } }).select('createdAt totalAmount paymentStatus').lean(),
    Order.find({ orderStatus: { $ne: 'Cancelled' } }).select('orderItems.name orderItems.quantity orderItems.price').lean(),
    Product.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$category', value: { $sum: 1 } } }]),
    Category.find().select('name').lean(),
  ]);
  const ym = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const ymd = (d) => `${ym(d)}-${String(d.getDate()).padStart(2, '0')}`;

  const monthly = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(since); d.setMonth(since.getMonth() + i);
    return { key: ym(d), month: d.toLocaleString('en', { month: 'short', year: '2-digit' }), revenue: 0, orders: 0 };
  });
  const daily = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(day30.getTime() + i * 864e5);
    return { key: ymd(d), day: d.toLocaleString('en', { day: 'numeric', month: 'short' }), sales: 0, orders: 0 };
  });
  const mIdx = new Map(monthly.map((m) => [m.key, m])), dIdx = new Map(daily.map((d) => [d.key, d]));
  for (const o of orders) {
    const created = new Date(o.createdAt);
    const m = mIdx.get(ym(created));
    if (m) { m.orders += 1; if (o.paymentStatus === 'Paid') m.revenue += o.totalAmount; }
    const d = dIdx.get(ymd(created));
    if (d) { d.orders += 1; d.sales += o.totalAmount; }
  }
  const best = new Map();
  for (const o of allItems) for (const i of o.orderItems) {
    const b = best.get(i.name) || { name: i.name, quantity: 0, revenue: 0 };
    b.quantity += i.quantity; b.revenue += i.quantity * i.price; best.set(i.name, b);
  }
  const names = new Map(cats.map((c) => [String(c._id), c.name]));
  res.json({
    success: true,
    monthly: monthly.map(({ key, ...r }) => r),
    daily: daily.map(({ key, ...r }) => r),
    bestSellers: [...best.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 8),
    categories: prodCats.map((c) => ({ name: names.get(String(c._id)) || 'Uncategorised', value: c.value })),
  });
});

export const listOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 15);
  const f = {};
  if (ORDER_STATUSES.includes(req.query.status)) f.orderStatus = req.query.status;
  if (req.query.paymentStatus) f.paymentStatus = req.query.paymentStatus;
  if (req.query.paymentMethod) f.paymentMethod = req.query.paymentMethod;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    f.$or = [{ orderNumber: rx }, { 'shippingAddress.fullName': rx }, { 'shippingAddress.phone': rx }, { transactionId: rx }];
  }
  const [orders, total] = await Promise.all([Order.find(f).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), Order.countDocuments(f)]);
  res.json({ success: true, orders, total, page, pages: Math.ceil(total / limit) });
});

export const getOrder = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) throw new AppError('Order not found.', 404);
  const order = await Order.findById(req.params.id).populate('user', 'name email phone').lean();
  if (!order) throw new AppError('Order not found.', 404);
  res.json({ success: true, order });
});

const FORWARD = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found.', 404);
  if (status === 'Cancelled') return res.json({ success: true, order: await cancelOrder(order, 'admin', note) });
  if (['Delivered', 'Cancelled'].includes(order.orderStatus)) throw new AppError(`A ${order.orderStatus.toLowerCase()} order can no longer change status.`, 400);
  if (FORWARD.indexOf(status) <= FORWARD.indexOf(order.orderStatus)) throw new AppError('Orders can only move forward through the status flow.', 400);
  if (order.paymentMethod === 'EASYPAISA' && order.paymentStatus !== 'Paid' && ['Processing', 'Shipped', 'Delivered'].includes(status))
    throw new AppError('Verify and approve the Easypaisa payment before processing or shipping this order.', 400);
  order.orderStatus = status;
  order.history.push({ type: 'order', status, note, by: 'admin' });
  if (status === 'Delivered' && order.paymentMethod === 'COD' && order.paymentStatus === 'Pending') {
    order.paymentStatus = 'Paid'; // cash collected on delivery
    order.history.push({ type: 'payment', status: 'Paid', note: 'Cash collected on delivery', by: 'system' });
  }
  await order.save();
  res.json({ success: true, order });
});

export const updatePayment = asyncHandler(async (req, res) => {
  const { action, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found.', 404);
  const ps = order.paymentStatus;
  let next;
  if (action === 'approve') {
    if (order.orderStatus === 'Cancelled') throw new AppError('Cannot approve payment on a cancelled order.', 400);
    if (!['Awaiting Verification', 'Rejected', 'Pending'].includes(ps)) throw new AppError(`Payment is already ${ps}.`, 400);
    next = 'Paid';
  } else if (action === 'reject') {
    if (order.paymentMethod !== 'EASYPAISA' || ps !== 'Awaiting Verification') throw new AppError('Only payments awaiting verification can be rejected.', 400);
    next = 'Rejected';
  } else if (action === 'refund') {
    if (ps !== 'Paid') throw new AppError('Only paid orders can be marked as refunded.', 400);
    next = 'Refunded';
  } else throw new AppError('Unknown payment action.', 400);
  order.paymentStatus = next;
  order.paymentNote = note || order.paymentNote;
  order.history.push({ type: 'payment', status: next, note, by: 'admin' });
  await order.save();
  res.json({ success: true, order });
});

export const customers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 20);
  const f = { role: 'customer' };
  if (req.query.search) { const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i'); f.$or = [{ name: rx }, { email: rx }, { phone: rx }]; }
  const [users, total] = await Promise.all([User.find(f).select('name email phone createdAt').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), User.countDocuments(f)]);
  const theirOrders = await Order.find({ user: { $in: users.map((u) => u._id) }, orderStatus: { $ne: 'Cancelled' } }).select('user totalAmount paymentStatus').lean();
  const map = new Map();
  for (const o of theirOrders) {
    const k = String(o.user); const cur = map.get(k) || { orders: 0, spent: 0 };
    cur.orders += 1; if (o.paymentStatus === 'Paid') cur.spent += o.totalAmount; map.set(k, cur);
  }
  res.json({ success: true, total, page, pages: Math.ceil(total / limit), customers: users.map((u) => ({ ...u, orders: map.get(String(u._id))?.orders || 0, spent: map.get(String(u._id))?.spent || 0 })) });
});

export const messages = asyncHandler(async (req, res) => {
  const list = await Message.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ success: true, messages: list });
});
