import slugify from 'slugify';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import DiscountCampaign from '../models/DiscountCampaign.js';
import StoreSettings from '../models/StoreSettings.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, isId, parsePage } from '../utils/helpers.js';
import { getActiveCampaigns, computePrice, attachPricing } from '../services/pricingService.js';
import { destroyImages } from '../utils/cloudinary.js';
import { quoteItems } from '../services/cartService.js';

const uniqueSlug = async (name, excludeId) => {
  const base = slugify(name, { lower: true, strict: true }) || 'product';
  let slug = base, n = 1;
  while (await Product.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) slug = `${base}-${++n}`;
  return slug;
};

const EDITABLE = ['name', 'description', 'brand', 'category', 'images', 'originalPrice', 'individualDiscountPercentage', 'stock', 'specifications', 'isFeatured', 'isActive'];
const clean = (b) => {
  const out = {};
  EDITABLE.forEach((k) => { if (b[k] !== undefined) out[k] = b[k]; });
  if (out.images) out.images = out.images.filter((i) => i?.url && /^https:\/\//.test(i.url)).map((i) => ({ url: i.url, publicId: i.publicId }));
  if (out.specifications) out.specifications = out.specifications.filter((s) => s?.key && s?.value);
  return out;
};

// Shared listing used by the public shop and the admin product table.
// Effective prices depend on live campaigns, so filtering/sorting by price or discount is done on computed values.
const listProducts = async (q, { admin = false } = {}) => {
  const filter = {};
  if (!admin) {
    filter.isActive = true;
    const cats = await Category.find({ isActive: true }).select('_id').lean();
    filter.category = { $in: cats.map((c) => c._id) };
  } else if (q.status === 'active') filter.isActive = true;
  else if (q.status === 'inactive') filter.isActive = false;

  if (q.category) {
    let catId = q.category;
    if (!isId(catId)) catId = (await Category.findOne({ slug: q.category }).select('_id').lean())?._id;
    if (!catId) return { items: [], total: 0, page: 1, pages: 0 };
    if (filter.category?.$in) filter.category = { $in: filter.category.$in.filter((c) => String(c) === String(catId)) };
    else filter.category = catId;
  }
  if (q.brand) filter.brand = { $in: String(q.brand).split(',').map((b) => new RegExp(`^${escapeRegex(b.trim())}$`, 'i')) };
  if (q.featured === 'true') filter.isFeatured = true;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    const catIds = (await Category.find({ name: rx }).select('_id').lean()).map((c) => c._id);
    const or = [{ name: rx }, { brand: rx }, ...(catIds.length ? [{ category: { $in: catIds } }] : [])];
    filter.$and = [...(filter.$and || []), { $or: or }];
  }
  const settings = await StoreSettings.get();
  if (q.availability === 'in-stock') filter.stock = { $gt: 0 };
  if (q.availability === 'out-of-stock') filter.stock = 0;
  if (q.lowStock === 'true') filter.stock = { $lte: settings.lowStockThreshold };

  const docs = await Product.find(filter).populate('category', 'name slug').lean();
  let items = await attachPricing(docs);

  const min = Number(q.minPrice), max = Number(q.maxPrice), minD = Number(q.minDiscount);
  if (q.minPrice && !isNaN(min)) items = items.filter((p) => p.pricing.finalPrice >= min);
  if (q.maxPrice && !isNaN(max)) items = items.filter((p) => p.pricing.finalPrice <= max);
  if (q.minDiscount && !isNaN(minD)) items = items.filter((p) => p.pricing.discountPercentage >= minD);

  const sorts = {
    'price-asc': (a, b) => a.pricing.finalPrice - b.pricing.finalPrice,
    'price-desc': (a, b) => b.pricing.finalPrice - a.pricing.finalPrice,
    newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    discount: (a, b) => b.pricing.discountPercentage - a.pricing.discountPercentage,
    popular: (a, b) => b.sold - a.sold || b.ratingAvg - a.ratingAvg,
    name: (a, b) => a.name.localeCompare(b.name),
    'stock-asc': (a, b) => a.stock - b.stock,
    'stock-desc': (a, b) => b.stock - a.stock,
  };
  items.sort(sorts[q.sort] || sorts.newest);

  const { page, limit, skip } = parsePage(q, admin ? 20 : 12);
  return { items: items.slice(skip, skip + limit), total: items.length, page, pages: Math.ceil(items.length / limit) };
};

export const getProducts = asyncHandler(async (req, res) => res.json({ success: true, ...(await listProducts(req.query)) }));
export const adminListProducts = asyncHandler(async (req, res) => res.json({ success: true, ...(await listProducts(req.query, { admin: true })) }));

export const getBrands = asyncHandler(async (req, res) => {
  const brands = await Product.distinct('brand', { isActive: true });
  res.json({ success: true, brands: brands.sort() });
});

const findProduct = (idOrSlug) => (isId(idOrSlug) ? Product.findById(idOrSlug) : Product.findOne({ slug: idOrSlug }));

export const getProduct = asyncHandler(async (req, res) => {
  const p = await findProduct(req.params.id).populate('category', 'name slug').lean();
  const isAdmin = req.user?.role === 'admin';
  if (!p || (!isAdmin && !p.isActive)) throw new AppError('Product not found.', 404);
  const [item] = await attachPricing([p]);
  res.json({ success: true, product: item });
});

export const getRelated = asyncHandler(async (req, res) => {
  const p = await findProduct(req.params.id).lean();
  if (!p) throw new AppError('Product not found.', 404);
  const docs = await Product.find({ category: p.category, _id: { $ne: p._id }, isActive: true }).populate('category', 'name slug').sort({ sold: -1 }).limit(4).lean();
  res.json({ success: true, items: await attachPricing(docs) });
});

export const quote = asyncHandler(async (req, res) => res.json({ success: true, cart: await quoteItems(req.body.items || []) }));

export const createProduct = asyncHandler(async (req, res) => {
  const data = clean(req.body);
  if (!(await Category.exists({ _id: data.category }))) throw new AppError('Selected category does not exist.', 400);
  data.slug = await uniqueSlug(data.name);
  const product = await Product.create(data);
  res.status(201).json({ success: true, product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);
  const data = clean(req.body);
  if (data.category && !(await Category.exists({ _id: data.category }))) throw new AppError('Selected category does not exist.', 400);
  if (data.images) {
    const keep = new Set(data.images.map((i) => i.publicId));
    await destroyImages(product.images.filter((i) => i.publicId && !keep.has(i.publicId)).map((i) => i.publicId));
  }
  if (data.name && data.name !== product.name) data.slug = await uniqueSlug(data.name, product._id);
  product.set(data);
  await product.save();
  res.json({ success: true, product });
});

export const updateStock = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { stock: req.body.stock }, { new: true, runValidators: true });
  if (!product) throw new AppError('Product not found.', 404);
  res.json({ success: true, product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);
  await destroyImages(product.images.map((i) => i.publicId));
  await Promise.all([
    User.updateMany({}, { $pull: { cart: { product: product._id }, wishlist: product._id } }),
    DiscountCampaign.updateMany({}, { $pull: { selectedProducts: product._id } }),
  ]);
  await product.deleteOne(); // existing orders keep their immutable snapshot
  res.json({ success: true, message: 'Product deleted.' });
});
