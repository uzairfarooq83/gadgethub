import slugify from 'slugify';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { destroyImages } from '../utils/cloudinary.js';

const withCounts = async (cats, onlyActive) => {
  const counts = await Product.aggregate([{ $match: onlyActive ? { isActive: true } : {} }, { $group: { _id: '$category', n: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  return cats.map((c) => ({ ...c, productCount: map.get(String(c._id)) || 0 }));
};
const body = (b) => ({
  name: b.name, description: b.description, isActive: b.isActive,
  image: b.image?.url && /^https:\/\//.test(b.image.url) ? { url: b.image.url, publicId: b.image.publicId } : undefined,
});
const strip = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

export const getCategories = asyncHandler(async (req, res) => {
  const cats = await Category.find({ isActive: true }).sort({ createdAt: 1 }).lean();
  res.json({ success: true, categories: await withCounts(cats, true) });
});
export const adminCategories = asyncHandler(async (req, res) => {
  const cats = await Category.find().sort({ createdAt: 1 }).lean();
  res.json({ success: true, categories: await withCounts(cats, false) });
});
export const createCategory = asyncHandler(async (req, res) => {
  const data = strip(body(req.body));
  data.slug = slugify(data.name, { lower: true, strict: true });
  res.status(201).json({ success: true, category: await Category.create(data) });
});
export const updateCategory = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new AppError('Category not found.', 404);
  const data = strip(body(req.body));
  if (data.image && cat.image?.publicId && cat.image.publicId !== data.image.publicId) await destroyImages([cat.image.publicId]);
  if (data.name) data.slug = slugify(data.name, { lower: true, strict: true });
  cat.set(data);
  await cat.save();
  res.json({ success: true, category: cat });
});
export const deleteCategory = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new AppError('Category not found.', 404);
  const n = await Product.countDocuments({ category: cat._id });
  if (n) throw new AppError(`This category still has ${n} product(s). Move or delete them first.`, 409);
  await destroyImages([cat.image?.publicId]);
  await cat.deleteOne();
  res.json({ success: true, message: 'Category deleted.' });
});
