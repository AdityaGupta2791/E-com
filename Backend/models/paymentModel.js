const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
      index: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    provider: {
      type: String,
      enum: ['razorpay'],
      required: true,
      default: 'razorpay'
    },
    providerOrderId: {
      type: String,
      index: true
    },
    providerPaymentId: {
      type: String,
      index: true
    },
    providerSignature: {
      type: String
    },
    amount: {
      type: Number,
      required: true
    },
    currency: {
      type: String,
      default: 'INR'
    },
    status: {
      type: String,
      enum: ['created', 'attempted', 'paid', 'failed', 'refunded'],
      default: 'created',
      index: true
    },
    method: {
      type: String,
      default: ''
    },
    errorCode: {
      type: String,
      default: ''
    },
    errorDescription: {
      type: String,
      default: ''
    },
    refundId: {
      type: String,
      default: ''
    },
    refundedAt: {
      type: Date
    },
    checkoutSnapshot: {
      type: mongoose.Schema.Types.Mixed
    },
    raw: {
      type: mongoose.Schema.Types.Mixed
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
