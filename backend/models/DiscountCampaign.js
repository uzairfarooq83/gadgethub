import mongoose from 'mongoose';
const schema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Campaign name is required'], trim: true, maxlength: 100 },
    type: { type: String, enum: ['GLOBAL', 'SELECTED_PRODUCTS'], required: true },
    percentage: { type: Number, required: true, min: [0, 'Percentage must be between 0 and 100'], max: [100, 'Percentage must be between 0 and 100'] },
    selectedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);
schema.index({ isActive: 1, startDate: 1, endDate: 1 });
export default mongoose.model('DiscountCampaign', schema);
