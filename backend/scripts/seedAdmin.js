// Creates the single owner admin from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD (backend .env). Safe to re-run.
import mongoose from 'mongoose';
import '../config/env.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import StoreSettings from '../models/StoreSettings.js';

const run = async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.');
  if (ADMIN_PASSWORD.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters.');
  await connectDB();
  await StoreSettings.get();

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    console.log(`ℹ️  An admin account already exists (${existingAdmin.email}). Nothing changed.`);
    console.log('   (Only one owner admin is supported. Passwords are never overwritten by this script.)');
    return;
  }
  const clash = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (clash) throw new Error('ADMIN_EMAIL belongs to a customer account. Use a different email for the admin; customers are never promoted.');

  await User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin', phone: '03466520321' });
  console.log(`✅ Admin created: ${ADMIN_EMAIL}  → log in at /admin/login`);
};

run().catch((e) => { console.error('❌', e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
