import StoreSettings from '../models/StoreSettings.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { pick } from '../utils/helpers.js';

export const getSettings = asyncHandler(async (req, res) => res.json({ success: true, settings: await StoreSettings.get() }));
export const updateSettings = asyncHandler(async (req, res) => {
  const s = await StoreSettings.get();
  // globalDiscountEnabled is intentionally NOT editable here: it mirrors the discount campaigns
  s.set(pick(req.body, ['storeName', 'contactEmail', 'contactPhone', 'easypaisaNumber', 'easypaisaAccountName', 'deliveryCharge', 'freeDeliveryThreshold', 'lowStockThreshold']));
  await s.save();
  res.json({ success: true, settings: s });
});
