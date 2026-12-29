import DiscountCampaign from '../models/DiscountCampaign.js';

/** Campaigns that are enabled AND inside their start/end window right now. Expired ones drop out automatically. */
export const getActiveCampaigns = (now = new Date()) =>
  DiscountCampaign.find({
    isActive: true,
    startDate: { $lte: now },
    $or: [{ endDate: null }, { endDate: { $gte: now } }],
  }).lean();

export const campaignStatus = (c, now = new Date()) => {
  if (!c.isActive) return 'disabled';
  if (new Date(c.startDate) > now) return 'scheduled';
  if (c.endDate && new Date(c.endDate) < now) return 'expired';
  return 'active';
};

const best = (list) => list.reduce((a, b) => (b.percentage > a.percentage ? b : a));

/**
 * Priority (never stacked): 1) SELECTED_PRODUCTS campaign  2) GLOBAL campaign  3) individual discount  4) none
 */
export const computePrice = (product, campaigns) => {
  const pid = String(product._id);
  const original = product.originalPrice;
  let pct = 0, source = 'NONE', campaignName = null;

  const selected = campaigns.filter((c) => c.type === 'SELECTED_PRODUCTS' && (c.selectedProducts || []).some((id) => String(id) === pid));
  const globals = campaigns.filter((c) => c.type === 'GLOBAL');

  if (selected.length) { const c = best(selected); pct = c.percentage; source = 'SELECTED_PRODUCTS'; campaignName = c.name; }
  else if (globals.length) { const c = best(globals); pct = c.percentage; source = 'GLOBAL'; campaignName = c.name; }
  else if (product.individualDiscountPercentage > 0) { pct = product.individualDiscountPercentage; source = 'INDIVIDUAL'; }

  const discountAmount = Math.round((original * pct) / 100);
  return { originalPrice: original, discountPercentage: pct, discountAmount, finalPrice: original - discountAmount, discountSource: source, campaignName };
};

export const attachPricing = async (products, campaigns) => {
  const camps = campaigns || (await getActiveCampaigns());
  return products.map((p) => ({ ...p, pricing: computePrice(p, camps) }));
};
