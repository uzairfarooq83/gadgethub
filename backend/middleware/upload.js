import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
// Magic-byte check so a renamed .exe cannot pass as an image
const sniff = (b) =>
  (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ||
  (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) ||
  (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP');

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (req, file, cb) => (ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(new AppError('Only JPG, PNG or WEBP images up to 5MB are allowed.', 400))),
});

export const verifyImages = (req, res, next) => {
  const files = req.files || (req.file ? [req.file] : []);
  if (!files.length) return next(new AppError('No image file received.', 400));
  if (!files.every((f) => sniff(f.buffer))) return next(new AppError('One of the files is not a valid image.', 400));
  next();
};
