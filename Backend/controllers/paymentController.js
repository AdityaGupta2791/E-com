const Order = require('../models/orderModel');
const Cart = require('../models/cartModel');
const Product = require('../models/productModel');
const Payment = require('../models/paymentModel');
const { getRazorpayInstance } = require('../config/razorpay');
const {
  verifyCheckoutSignature,
  verifyWebhookSignature
} = require('../utils/razorpaySignature');
const {
  decrementStockForOrder,
  ensureStockAvailable
} = require('../utils/orderUtils');

const TERMINAL_PAYMENT_STATUSES = ['paid', 'failed', 'refunded'];

// POST /payments/razorpay/order
// Creates a Razorpay order for an existing internal order (paymentMethod=razorpay)
const createRazorpayOrder = async (req, res) => {
  try {
    const userId = req.user._id;
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'orderId is required' });
    }

    const order = await Order.findOne({ _id: orderId, user: userId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.paymentMethod !== 'razorpay') {
      return res.status(400).json({ success: false, message: 'Order is not a Razorpay order' });
    }
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'Order already paid' });
    }

    const amountPaise = Math.round(Number(order.totalAmount) * 100);
    const currency = 'INR';

    const razorpay = getRazorpayInstance();
    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency,
      receipt: String(order._id),
      notes: { internalOrderId: String(order._id), userId: String(userId) }
    });

    const payment = await Payment.create({
      orderId: order._id,
      userId,
      provider: 'razorpay',
      providerOrderId: rzpOrder.id,
      amount: amountPaise,
      currency,
      status: 'created',
      raw: rzpOrder
    });

    return res.status(200).json({
      success: true,
      key_id: process.env.RAZORPAY_KEY_ID,
      amount: amountPaise,
      currency,
      razorpayOrderId: rzpOrder.id,
      internalOrderId: String(order._id),
      paymentId: String(payment._id)
    });
  } catch (err) {
    console.error('createRazorpayOrder error:', err.message);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

// POST /payments/razorpay/verify
// Verifies signature returned by Razorpay Checkout, then commits the order.
const verifyRazorpayPayment = async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Missing payment fields' });
    }

    const payment = await Payment.findOne({
      providerOrderId: razorpay_order_id,
      userId
    });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    const order = await Order.findOne({ _id: payment.orderId, user: userId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Idempotency: already finalized
    if (order.paymentStatus === 'paid') {
      return res.status(200).json({ success: true, order, alreadyPaid: true });
    }

    const valid = verifyCheckoutSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature
    });

    if (!valid) {
      payment.status = 'failed';
      payment.errorDescription = 'Invalid signature';
      await payment.save();
      order.paymentStatus = 'failed';
      await order.save();
      return res.status(400).json({ success: false, message: 'Invalid payment signature' });
    }

    // Re-validate stock before committing (TOCTOU guard)
    const stockError = await ensureStockAvailable(Product, order.products);
    if (stockError) {
      payment.status = 'failed';
      payment.errorDescription = stockError.message;
      await payment.save();
      order.paymentStatus = 'failed';
      await order.save();
      return res.status(stockError.status).json({
        success: false,
        message: `${stockError.message}. Please contact support for refund.`
      });
    }

    payment.providerPaymentId = razorpay_payment_id;
    payment.providerSignature = razorpay_signature;
    payment.status = 'paid';
    await payment.save();

    order.paymentStatus = 'paid';
    await order.save();

    await decrementStockForOrder(Product, order.products);
    try {
      await Cart.findOneAndDelete({ user: userId });
    } catch (e) {
      // ignore cart clear errors
    }

    return res.status(200).json({ success: true, order });
  } catch (err) {
    console.error('verifyRazorpayPayment error:', err.message);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

// POST /payments/razorpay/webhook
// Public endpoint, signed by RAZORPAY_WEBHOOK_SECRET. Mounted with raw body parser.
// Idempotent fallback in case the user closes the browser after paying.
const razorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.body; // Buffer when express.raw is used

    const valid = verifyWebhookSignature({
      rawBody: rawBody && rawBody.toString ? rawBody.toString('utf8') : rawBody,
      signature
    });
    if (!valid) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const payload =
      typeof rawBody === 'string' ? JSON.parse(rawBody) : JSON.parse(rawBody.toString('utf8'));

    const event = payload.event;
    const paymentEntity = payload?.payload?.payment?.entity;
    if (!paymentEntity) {
      return res.status(200).json({ received: true });
    }

    const payment = await Payment.findOne({ providerOrderId: paymentEntity.order_id });
    if (!payment) {
      // Unknown payment — accept to stop retries
      return res.status(200).json({ received: true });
    }

    // Already finalized — skip
    if (TERMINAL_PAYMENT_STATUSES.includes(payment.status)) {
      return res.status(200).json({ received: true, idempotent: true });
    }

    const order = await Order.findById(payment.orderId);
    if (!order) {
      return res.status(200).json({ received: true });
    }

    if (event === 'payment.captured' || event === 'payment.authorized') {
      payment.providerPaymentId = paymentEntity.id;
      payment.method = paymentEntity.method || '';
      payment.status = 'paid';
      payment.raw = paymentEntity;
      await payment.save();

      if (order.paymentStatus !== 'paid') {
        const stockError = await ensureStockAvailable(Product, order.products);
        if (!stockError) {
          order.paymentStatus = 'paid';
          await order.save();
          await decrementStockForOrder(Product, order.products);
          try {
            await Cart.findOneAndDelete({ user: order.user });
          } catch (e) {
            // ignore
          }
        } else {
          order.paymentStatus = 'paid'; // money received; stock conflict needs manual ops
          await order.save();
        }
      }
    } else if (event === 'payment.failed') {
      payment.status = 'failed';
      payment.errorCode = paymentEntity.error_code || '';
      payment.errorDescription = paymentEntity.error_description || '';
      payment.raw = paymentEntity;
      await payment.save();

      if (order.paymentStatus === 'pending') {
        order.paymentStatus = 'failed';
        await order.save();
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('razorpayWebhook error:', err.message);
    // Return 200 to avoid Razorpay retry storms on parser errors
    return res.status(200).json({ received: true });
  }
};

// GET /payments/order/:orderId  (admin)
// Returns all Payment attempts for an order — used by admin UI to resolve refundable payment.
const listPaymentsForOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const payments = await Payment.find({ orderId }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, payments });
  } catch (err) {
    console.error('listPaymentsForOrder error:', err.message);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

// POST /payments/:paymentId/refund  (admin)
const refundPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { amount } = req.body || {};

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }
    if (payment.status !== 'paid') {
      return res.status(400).json({ success: false, message: 'Only paid payments can be refunded' });
    }
    if (!payment.providerPaymentId) {
      return res.status(400).json({ success: false, message: 'Missing provider payment id' });
    }

    const razorpay = getRazorpayInstance();
    const refundAmount = amount ? Math.round(Number(amount) * 100) : payment.amount;
    const refund = await razorpay.payments.refund(payment.providerPaymentId, {
      amount: refundAmount
    });

    payment.status = 'refunded';
    payment.refundId = refund.id;
    payment.refundedAt = new Date();
    payment.raw = refund;
    await payment.save();

    const order = await Order.findById(payment.orderId);
    if (order) {
      order.paymentStatus = 'refunded';
      await order.save();
    }

    return res.status(200).json({ success: true, refund, payment });
  } catch (err) {
    console.error('refundPayment error:', err.message);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

module.exports = {
  createRazorpayOrder,
  verifyRazorpayPayment,
  razorpayWebhook,
  refundPayment,
  listPaymentsForOrder
};
