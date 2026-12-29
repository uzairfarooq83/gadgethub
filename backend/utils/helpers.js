import mongoose from 'mongoose';
export const escapeRegex = (s = '') => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const isId = (v) => mongoose.isValidObjectId(v);
export const pick = (obj, keys) => keys.reduce((a, k) => (obj[k] !== undefined ? { ...a, [k]: obj[k] } : a), {});
export const parsePage = (q, def = 12, max = 60) => {
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || def, 1), max);
  return { page, limit, skip: (page - 1) * limit };
};
export const PK_PHONE = /^(?:\+92|0)?3\d{9}$/;
