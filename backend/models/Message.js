import mongoose from 'mongoose';
const schema = new mongoose.Schema(
  {
    type: { type: String, enum: ['contact', 'newsletter'], required: true },
    name: { type: String, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true },
    subject: { type: String, trim: true, maxlength: 150 },
    message: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);
schema.index({ type: 1, email: 1 });
export default mongoose.model('Message', schema);
