// npm run seed        -> adds missing demo categories & products (idempotent, never touches users/orders)
// npm run seed:reset  -> after typing RESET, removes ONLY demo (isDemo) products/categories/campaigns, then reseeds
import mongoose from 'mongoose';
import readline from 'readline';
import slugify from 'slugify';
import '../config/env.js';
import { connectDB } from '../config/db.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Review from '../models/Review.js';
import DiscountCampaign from '../models/DiscountCampaign.js';
import StoreSettings from '../models/StoreSettings.js';
import { CATEGORIES, PRODUCTS } from './seedData.js';

const ask = (q) => new Promise((res) => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); rl.question(q, (a) => { rl.close(); res(a); }); });
const slug = (s) => slugify(s, { lower: true, strict: true });

const reset = async () => {
  console.log('\n⚠️  RESET will delete DEMO products, categories, demo discount campaigns and reviews of those demo products.');
  console.log('    Admin accounts, customer accounts and customer orders are NEVER deleted.\n');
  if ((await ask('Type RESET to continue: ')).trim() !== 'RESET') { console.log('Cancelled. Nothing was changed.'); return false; }
  const demoProducts = await Product.find({ isDemo: true }).select('_id');
  const ids = demoProducts.map((p) => p._id);
  await Review.deleteMany({ product: { $in: ids } });
  await User.updateMany({}, { $pull: { cart: { product: { $in: ids } }, wishlist: { $in: ids } } });
  const p = await Product.deleteMany({ isDemo: true });
  const c = await Category.deleteMany({ isDemo: true });
  const d = await DiscountCampaign.deleteMany({ isDemo: true });
  console.log(`🧹 Removed ${p.deletedCount} products, ${c.deletedCount} categories, ${d.deletedCount} demo campaigns.`);
  return true;
};

const seed = async () => {
  for (const [name, description] of CATEGORIES)
    await Category.updateOne({ name }, { $setOnInsert: { name, slug: slug(name), description, isActive: true, isDemo: true } }, { upsert: true });
  const cats = new Map((await Category.find().lean()).map((c) => [c.name, c._id]));

  let inserted = 0, skipped = 0;
  for (const [name, brand, cat, price, disc, stock, featured, description, specs] of PRODUCTS) {
    if (!cats.has(cat)) throw new Error(`Category missing: ${cat}`);
    const r = await Product.updateOne({ slug: slug(name) }, { $setOnInsert: {
      name, slug: slug(name), brand, category: cats.get(cat), description, originalPrice: price, individualDiscountPercentage: disc, stock,
      specifications: specs.split('|').map((s) => { const i = s.indexOf(':'); return { key: s.slice(0, i), value: s.slice(i + 1) }; }),
      images: [], // the storefront shows a category-specific fallback until real photos are uploaded from the admin panel
      isFeatured: !!featured, isActive: true, isDemo: true, sold: Math.floor(Math.random() * 40),
    } }, { upsert: true });
    r.upsertedCount ? inserted++ : skipped++;
  }

  // Demo global campaign exists but is DISABLED. Enable it from Admin → Discounts & Promotions.
  await DiscountCampaign.updateOne({ name: 'Demo Global Sale', isDemo: true }, { $setOnInsert: { name: 'Demo Global Sale', type: 'GLOBAL', percentage: 10, isActive: false, startDate: new Date(), endDate: null, isDemo: true } }, { upsert: true });
  const s = await StoreSettings.get();
  if (!(await DiscountCampaign.exists({ type: 'GLOBAL', isActive: true }))) { s.globalDiscountEnabled = false; await s.save(); }

  console.log(`✅ Seeding complete: ${inserted} products inserted, ${skipped} already existed. Total demo catalogue: ${PRODUCTS.length}.`);
};

const run = async () => {
  await connectDB();
  if (process.argv.includes('--reset') && !(await reset())) return;
  await seed();
};
run().catch((e) => { console.error('❌ Seeding failed:', e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
