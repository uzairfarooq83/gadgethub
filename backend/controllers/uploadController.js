import { asyncHandler } from '../utils/asyncHandler.js';
import { uploadBuffer } from '../utils/cloudinary.js';

const make = (folder) => asyncHandler(async (req, res) => {
  const files = req.files || [req.file];
  const images = await Promise.all(files.map((f) => uploadBuffer(f.buffer, folder)));
  res.status(201).json({ success: true, images });
});
export const uploadProductImages = make('products');
export const uploadCategoryImage = make('categories');
export const uploadPaymentScreenshot = make('payments');
