import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { getActiveCampaigns, computePrice } from './pricingService.js';

export const computeDelivery = (itemsTotal, settings) => {
  if (itemsTotal <= 0) return 0;
  if (settings.freeDeliveryThreshold > 0 && itemsTotal >= settings.freeDeliveryThreshold) return 0;
  return settings.deliveryCharge;
};

/**
 * Turns raw [{productId, quantity}] into authoritative priced lines.
 * Prices, discounts, availability and stock ALWAYS come from the database, never from the client.
 */
export async function quoteItems(rawItems = []) {
  const merged = new Map();
  for (const it of rawItems) {
    const id = String(it.productId ?? it.product?._id ?? it.product ?? '');
    if (!mongoose.isValidObjectId(id)) continue;
    const qty = Math.min(Math.max(parseInt(it.quantity, 10) || 1, 1), 99);
    const cur = merged.get(id);
    if (cur) cur.quantity = Math.min(cur.quantity + qty, 99);
    else merged.set(id, { productId: id, quantity: qty, itemId: it.itemId });
  }
  const [products, campaigns] = await Promise.all([
    Product.find({ _id: { $in: [...merged.keys()] } }).populate('category', 'name slug isActive').lean(),
    getActiveCampaigns(),
  ]);
  const byId = new Map(products.map((p) => [String(p._id), p]));

  let subtotal = 0, totalDiscount = 0, hasIssues = false;
  const lines = [...merged.values()].map(({ productId, quantity, itemId }) => {
    const p = byId.get(productId);
    if (!p || !p.isActive || (p.category && p.category.isActive === false)) {
      hasIssues = true;
      return { key: productId, itemId, productId, quantity, available: false, issue: 'This product is no longer available', product: p ? { _id: p._id, name: p.name, image: p.images?.[0]?.url || null, category: p.category } : null };
    }
    const pricing = computePrice(p, campaigns);
    const ok = p.stock >= quantity;
    if (!ok) hasIssues = true;
    else { subtotal += pricing.originalPrice * quantity; totalDiscount += pricing.discountAmount * quantity; }
    return {
      key: productId, itemId, productId, quantity, pricing, stock: p.stock, available: ok,
      issue: ok ? null : p.stock === 0 ? 'Out of stock' : `Only ${p.stock} left in stock`,
      lineTotal: pricing.finalPrice * quantity,
      product: { _id: p._id, name: p.name, slug: p.slug, brand: p.brand, image: p.images?.[0]?.url || null, category: p.category },
    };
  });
  return { lines, subtotal, totalDiscount, itemsTotal: subtotal - totalDiscount, hasIssues };
}
