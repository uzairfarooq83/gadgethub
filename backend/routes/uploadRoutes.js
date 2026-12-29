import { Router } from 'express';
import { admin, protect } from '../middleware/auth.js';
import { imageUpload, verifyImages } from '../middleware/upload.js';
import { uploadProductImages, uploadCategoryImage, uploadPaymentScreenshot } from '../controllers/uploadController.js';

const r = Router();
r.post('/product-images', admin, imageUpload.array('images', 8), verifyImages, uploadProductImages);
r.post('/category-image', admin, imageUpload.single('image'), verifyImages, uploadCategoryImage);
r.post('/payment-screenshot', protect, imageUpload.single('image'), verifyImages, uploadPaymentScreenshot);
export default r;
