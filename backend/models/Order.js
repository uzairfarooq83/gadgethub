import mongoose from 'mongoose';

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
export const PAYMENT_STATUSES = ['Pending', 'Awaiting Verification', 'Paid', 'Rejected', 'Refunded'];

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: { type: String, required: true },       // immutable snapshot
    image: String,
    brand: String,
    originalPrice: { type: Number, required: true },
    discountPercentage: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 }, // per unit
    price: { type: Number, required: true },      // final unit price paid
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const historySchema = new mongoose.Schema(
  { type: { type: String, enum: ['order', 'payment'] }, status: String, note: String, by: String, at: { type: Date, default: Date.now } },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    orderItems: { type: [itemSchema], validate: [(v) => v.length > 0, 'Order must contain items'] },
    shippingAddress: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      instructions: { type: String, trim: true, default: '' },
    },
    subtotal: { type: Number, required: true },       // sum of original prices
    totalDiscount: { type: Number, required: true },
    deliveryCharges: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['EASYPAISA', 'COD'], required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'Pending' },
    transactionId: { type: String, trim: true },
    paymentScreenshot: { url: String, publicId: String },
    paymentNote: String,
    orderStatus: { type: String, enum: ORDER_STATUSES, default: 'Pending', index: true },
    stockRestored: { type: Boolean, default: false },
    history: [historySchema],
  },
  { timestamps: true }
);
orderSchema.index({ createdAt: -1 });
orderSchema.index({ transactionId: 1 }, { sparse: true });
orderSchema.pre('validate', function (next) {
  if (!this.orderNumber) this.orderNumber = `GH-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0')}`;
  next();
});
export default mongoose.model('Order', orderSchema);
