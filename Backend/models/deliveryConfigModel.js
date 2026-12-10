const mongoose = require('mongoose');

const deliveryConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
      immutable: true
    },
    shippingFee: {
      type: Number,
      default: 49,
      min: 0
    },
    freeShippingEnabled: {
      type: Boolean,
      default: true
    },
    freeShippingThreshold: {
      type: Number,
      default: 499,
      min: 0
    },
    estimatedDeliveryDays: {
      type: String,
      default: '3-5 business days',
      trim: true
    },
    codEnabled: {
      type: Boolean,
      default: true
    },
    deliveryNotes: {
      type: String,
      default: '',
      trim: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('DeliveryConfig', deliveryConfigSchema);
