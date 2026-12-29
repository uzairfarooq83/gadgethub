import DiscountCampaign from '../models/DiscountCampaign.js';
import Product from '../models/Product.js';
import StoreSettings from '../models/StoreSettings.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getActiveCampaigns, campaignStatus, attachPricing } from '../services/pricingService.js';

const syncGlobalFlag = async () => {
  const on = await DiscountCampaign.exists({ type: 'GLOBAL', isActive: true });
  const s = await StoreSettings.get();
  s.globalDiscountEnabled = !!on;
  await s.save();
};

const overlapsActiveGlobal = async (doc, excludeId) => {
  if (doc.type !== 'GLOBAL' || !doc.isActive) return false;
  const start = doc.startDate || new Date();
  const end = doc.endDate || new Date('9999-12-31');
  const others = await DiscountCampaign.find({ type: 'GLOBAL', isActive: true, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }).lean();
  return others.some((o) => new Date(o.startDate) <= end && (o.endDate ? new Date(o.endDate) >= start : true));
};

const readBody = (b) => {
  const out = {
    name: b.name, type: b.type, percentage: Number(b.percentage),
    startDate: b.startDate ? new Date(b.startDate) : new Date(),
    endDate: b.endDate ? new Date(b.endDate) : null,
    isActive: b.isActive !== undefined ? !!b.isActive : true,
    selectedProducts: b.type === 'SELECTED_PRODUCTS' ? b.selectedProducts || [] : [],
  };
  if (!(out.percentage > 0 && out.percentage <= 100)) throw new AppError('Discount percentage must be greater than 0 and at most 100.', 400);
  if (out.endDate && out.endDate <= out.startDate) throw new AppError('Expiry date must be after the start date.', 400);
  if (out.type === 'SELECTED_PRODUCTS' && !out.selectedProducts.length) throw new AppError('Select at least one product.', 400);
  return out;
};

export const listCampaigns = asyncHandler(async (req, res) => {
  const list = await DiscountCampaign.find().sort({ createdAt: -1 }).lean();
  const activeProducts = await Product.countDocuments({ isActive: true });
  res.json({
    success: true,
    campaigns: list.map((c) => ({ ...c, status: campaignStatus(c), affectedCount: c.type === 'GLOBAL' ? activeProducts : c.selectedProducts.length })),
  });
});

// Public: lets the homepage show a sale banner without exposing admin data
export const publicGlobal = asyncHandler(async (req, res) => {
  const g = (await getActiveCampaigns()).filter((c) => c.type === 'GLOBAL').sort((a, b) => b.percentage - a.percentage)[0];
  res.json({ success: true, active: !!g, percentage: g?.percentage || 0, name: g?.name || null, endDate: g?.endDate || null });
});

export const createCampaign = asyncHandler(async (req, res) => {
  const data = readBody(req.body);
  if (data.type === 'SELECTED_PRODUCTS') {
    const n = await Product.countDocuments({ _id: { $in: data.selectedProducts } });
    if (n !== data.selectedProducts.length) throw new AppError('One or more selected products do not exist.', 400);
  }
  if (await overlapsActiveGlobal(data)) throw new AppError('Another global discount is already enabled for this period. Disable it first.', 409);
  const c = await DiscountCampaign.create(data);
  await syncGlobalFlag();
  res.status(201).json({ success: true, campaign: c });
});

export const updateCampaign = asyncHandler(async (req, res) => {
  const c = await DiscountCampaign.findById(req.params.id);
  if (!c) throw new AppError('Campaign not found.', 404);
  const data = readBody({ ...c.toObject(), ...req.body, type: c.type });
  if (await overlapsActiveGlobal({ ...data, type: c.type }, c._id)) throw new AppError('Another global discount is already enabled for this period.', 409);
  c.set(data);
  await c.save();
  await syncGlobalFlag();
  res.json({ success: true, campaign: c });
});

export const deleteCampaign = asyncHandler(async (req, res) => {
  const c = await DiscountCampaign.findByIdAndDelete(req.params.id);
  if (!c) throw new AppError('Campaign not found.', 404);
  await syncGlobalFlag();
  res.json({ success: true, message: 'Campaign deleted.' });
});

export const affectedProducts = asyncHandler(async (req, res) => {
  const c = await DiscountCampaign.findById(req.params.id).lean();
  if (!c) throw new AppError('Campaign not found.', 404);
  const filter = c.type === 'GLOBAL' ? { isActive: true } : { _id: { $in: c.selectedProducts } };
  const docs = await Product.find(filter).select('name brand originalPrice individualDiscountPercentage images stock isActive').lean();
  const items = (await attachPricing(docs)).map((p) => ({ ...p, overridden: p.pricing.discountSource !== c.type }));
  res.json({ success: true, status: campaignStatus(c), items });
});
