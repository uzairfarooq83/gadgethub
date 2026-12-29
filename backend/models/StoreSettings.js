import mongoose from 'mongoose';
const schema = new mongoose.Schema(
  {
    storeName: { type: String, default: 'GadgetHub' },
    contactEmail: { type: String, default: 'uzairf89@gmail.com' },
    contactPhone: { type: String, default: '03466520321' },
    easypaisaNumber: { type: String, default: '03466520321' },
    easypaisaAccountName: { type: String, default: 'Uzair' },
    deliveryCharge: { type: Number, default: 250, min: 0 },
    freeDeliveryThreshold: { type: Number, default: 10000, min: 0 }, // 0 = free delivery disabled
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    currency: { type: String, default: 'PKR' },
    globalDiscountEnabled: { type: Boolean, default: false }, // mirrors whether an enabled GLOBAL campaign exists
  },
  { timestamps: true }
);
schema.statics.get = async function () {
  return (await this.findOne()) || (await this.create({}));
};
export default mongoose.model('StoreSettings', schema);
