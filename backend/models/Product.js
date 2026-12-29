import mongoose from 'mongoose';
const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 140 },
    slug: { type: String, unique: true, index: true },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 4000 },
    brand: { type: String, required: [true, 'Brand is required'], trim: true, maxlength: 60, index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: [true, 'Category is required'], index: true },
    images: [{ url: { type: String, required: true }, publicId: String, _id: false }],
    originalPrice: { type: Number, required: [true, 'Price is required'], min: [1, 'Price must be greater than 0'] },
    individualDiscountPercentage: { type: Number, default: 0, min: [0, 'Discount cannot be negative'], max: [100, 'Discount cannot exceed 100'] },
    stock: { type: Number, required: true, min: [0, 'Stock cannot be negative'], default: 0 },
    specifications: [{ key: { type: String, trim: true }, value: { type: String, trim: true }, _id: false }],
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sold: { type: Number, default: 0, min: 0 },
    ratingAvg: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);
productSchema.index({ name: 'text', brand: 'text' });
productSchema.index({ isActive: 1, createdAt: -1 });
export default mongoose.model('Product', productSchema);
