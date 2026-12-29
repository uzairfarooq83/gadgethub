import User from '../models/User.js';
import Product from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { quoteItems } from '../services/cartService.js';

const respond = async (res, user) => {
  const items = user.cart.map((c) => ({ productId: c.product, quantity: c.quantity, itemId: c._id }));
  res.json({ success: true, cart: await quoteItems(items) });
};
const stockOf = async (id) => {
  const p = await Product.findById(id).select('stock isActive').lean();
  if (!p || !p.isActive) throw new AppError('This product is not available.', 404);
  if (p.stock < 1) throw new AppError('This product is out of stock.', 409);
  return p.stock;
};

export const getCart = asyncHandler(async (req, res) => respond(res, req.user));

export const addToCart = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const qty = Math.max(parseInt(req.body.quantity, 10) || 1, 1);
  const stock = await stockOf(productId);
  const existing = req.user.cart.find((c) => String(c.product) === String(productId));
  const next = Math.min((existing?.quantity || 0) + qty, stock, 99);
  if (existing) existing.quantity = next; else req.user.cart.push({ product: productId, quantity: next });
  await req.user.save();
  await respond(res, req.user);
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const item = req.user.cart.id(req.params.itemId);
  if (!item) throw new AppError('Cart item not found.', 404);
  const stock = await stockOf(item.product);
  item.quantity = Math.min(Math.max(parseInt(req.body.quantity, 10) || 1, 1), stock, 99);
  await req.user.save();
  await respond(res, req.user);
});

export const removeCartItem = asyncHandler(async (req, res) => {
  req.user.cart = req.user.cart.filter((c) => String(c._id) !== String(req.params.itemId));
  await req.user.save();
  await respond(res, req.user);
});

export const clearCart = asyncHandler(async (req, res) => { req.user.cart = []; await req.user.save(); await respond(res, req.user); });

// After login: merge the guest's local cart, capped by stock
export const mergeCart = asyncHandler(async (req, res) => {
  for (const it of (req.body.items || []).slice(0, 50)) {
    const p = await Product.findById(it.productId).select('stock isActive').lean().catch(() => null);
    if (!p || !p.isActive || p.stock < 1) continue;
    const qty = Math.max(parseInt(it.quantity, 10) || 1, 1);
    const ex = req.user.cart.find((c) => String(c.product) === String(it.productId));
    const next = Math.min((ex?.quantity || 0) + qty, p.stock, 99);
    if (ex) ex.quantity = next; else req.user.cart.push({ product: it.productId, quantity: next });
  }
  await req.user.save();
  await respond(res, req.user);
});
