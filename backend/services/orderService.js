import Product from '../models/Product.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import StoreSettings from '../models/StoreSettings.js';
import { AppError } from '../utils/AppError.js';
import { quoteItems, computeDelivery } from './cartService.js';

export const quoteOrder = async (items) => {
  const settings = await StoreSettings.get();
  const q = await quoteItems(items);
  const deliveryCharges = computeDelivery(q.itemsTotal, settings);
  return { ...q, deliveryCharges, totalAmount: q.itemsTotal + deliveryCharges, freeDeliveryThreshold: settings.freeDeliveryThreshold };
};

/**
 * Stock is reserved with atomic conditional updates ({stock: {$gte: qty}}), so concurrent orders can never
 * push stock below zero. If anything fails midway, already-reserved stock is released.
 */
export async function createOrder(user, payload) {
  const { items, shippingAddress, paymentMethod, transactionId, paymentScreenshot, fromCart } = payload;
  const quote = await quoteOrder(items);
  if (!quote.lines.length) throw new AppError('Your order has no items.', 400);
  const bad = quote.lines.find((l) => !l.available);
  if (bad) throw new AppError(`${bad.product?.name || 'An item'}: ${bad.issue}. Please update your cart.`, 409);

  if (paymentMethod === 'EASYPAISA') {
    if (!transactionId || !paymentScreenshot?.url) throw new AppError('Easypaisa orders need a transaction ID and payment screenshot.', 400);
    const dup = await Order.findOne({ transactionId, orderStatus: { $ne: 'Cancelled' } }).select('_id');
    if (dup) throw new AppError('This transaction ID has already been used for another order.', 409);
  }

  const reserved = [];
  try {
    for (const l of quote.lines) {
      const doc = await Product.findOneAndUpdate(
        { _id: l.productId, isActive: true, stock: { $gte: l.quantity } },
        { $inc: { stock: -l.quantity, sold: l.quantity } }, { new: true });
      if (!doc) throw new AppError(`${l.product.name} just went out of stock. Please review your cart.`, 409);
      reserved.push(l);
      if (doc.stock < 0) throw new AppError(`${l.product.name} just went out of stock. Please review your cart.`, 409); // defence in depth; rollback releases reserved stock
    }
    const order = await Order.create({
      user: user._id,
      orderItems: quote.lines.map((l) => ({
        product: l.productId, name: l.product.name, image: l.product.image, brand: l.product.brand,
        originalPrice: l.pricing.originalPrice, discountPercentage: l.pricing.discountPercentage,
        discountAmount: l.pricing.discountAmount, price: l.pricing.finalPrice, quantity: l.quantity,
      })),
      shippingAddress,
      subtotal: quote.subtotal, totalDiscount: quote.totalDiscount, deliveryCharges: quote.deliveryCharges, totalAmount: quote.totalAmount,
      paymentMethod,
      paymentStatus: paymentMethod === 'EASYPAISA' ? 'Awaiting Verification' : 'Pending',
      transactionId: paymentMethod === 'EASYPAISA' ? transactionId : undefined,
      paymentScreenshot: paymentMethod === 'EASYPAISA' ? paymentScreenshot : undefined,
      history: [
        { type: 'order', status: 'Pending', note: 'Order placed', by: 'customer' },
        { type: 'payment', status: paymentMethod === 'EASYPAISA' ? 'Awaiting Verification' : 'Pending', note: paymentMethod === 'EASYPAISA' ? 'Payment proof submitted' : 'Cash on delivery', by: 'customer' },
      ],
    });
    if (fromCart) {
      const ordered = new Set(quote.lines.map((l) => String(l.productId)));
      const fresh = await User.findById(user._id);
      fresh.cart = fresh.cart.filter((c) => !ordered.has(String(c.product)));
      await fresh.save();
    }
    return order;
  } catch (err) {
    await restoreStockFor(reserved.map((l) => ({ product: l.productId, quantity: l.quantity })));
    throw err;
  }
}

export const restoreStockFor = (items) =>
  items.length
    ? Product.bulkWrite(items.map((i) => ({ updateOne: { filter: { _id: i.product }, update: { $inc: { stock: i.quantity, sold: -i.quantity } } } })))
    : null;

/** Cancels an order once, restoring stock exactly once. */
export async function cancelOrder(order, by, note) {
  if (['Delivered', 'Cancelled'].includes(order.orderStatus)) throw new AppError(`A ${order.orderStatus.toLowerCase()} order cannot be cancelled.`, 400);
  order.orderStatus = 'Cancelled';
  order.history.push({ type: 'order', status: 'Cancelled', note: note || 'Order cancelled', by });
  if (!order.stockRestored) {
    await restoreStockFor(order.orderItems.map((i) => ({ product: i.product, quantity: i.quantity })));
    order.stockRestored = true;
  }
  await order.save();
  return order;
}
