import { v2 as cloudinary } from 'cloudinary';
import { AppError } from './AppError.js';

const configured = () => process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET;
if (configured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export const uploadBuffer = (buffer, folder) =>
  new Promise((resolve, reject) => {
    if (!configured()) return reject(new AppError('Image uploads are not configured on the server (Cloudinary keys missing).', 503));
    const stream = cloudinary.uploader.upload_stream(
      { folder: `gadgethub/${folder}`, resource_type: 'image', transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }] },
      (err, result) => (err ? reject(new AppError('Image upload failed. Please try again.', 502)) : resolve({ url: result.secure_url, publicId: result.public_id }))
    );
    stream.end(buffer);
  });

export const destroyImages = async (publicIds = []) => {
  if (!configured()) return;
  await Promise.allSettled(publicIds.filter(Boolean).map((id) => cloudinary.uploader.destroy(id)));
};
