const Order = require('../models/orderModel');
const Cart = require('../models/cartModel');
const Product = require('../models/productModel');
const Payment = require('../models/paymentModel');
const User = require('../models/userModel');
const { getRazorpayInstance } = require('../config/razorpay');
const {
  verifyCheckoutSignature,
  verifyWebhookSignature
} = require('../utils/razorpaySignature');
const {
  decrementStockForOrder,
  ensureStockAvailable,
  prepareOrderCheckout
} = require('../utils/orderUtils');
const { getOrCreateDeliveryConfig } = require('./deliveryController');
const { sendOrderConfirmationEmail } = require('../services/orderEmailService');

const TERMINAL_PAYMENT_STATUSES = ['paid', 'failed', 'refunded'];

async function createOrderFromSnapshot(userId, snapshot) {
  return Order.create({
    user: userId,
    products: snapshot.products,
    subtotalAmount: snapshot.subtotalAmount,
    shippingFee: snapshot.shippingFee,
    totalAmount: snapshot.totalAmount,
    address: snapshot.address,
    paymentMethod: 'razorpay',
    paymentStatus: 'paid'
  });
}

// POST /payments/razorpay/checkout
// Initiates a Razorpay order from the user's cart/items BEFORE creating an internal Order.
// An internal Order is only created once payment is verified or captured via webhook.
const initiateRazorpayCheckout = async (req, res) => {
  try {
    const userId = req.user._id;
    const { products, address } = req.body || {};

    if (!address || !address.fullName || !address.phone || !address.addressLine1) {
      return res.status(400).json({ success: false, message: 'Shipping address is required' });
    }

    const deliveryConfig = await getOrCreateDeliveryConfig();
    const prepared = await prepareOrderCheckout({
      Cart,
      Product,
      userId,
      requestedProducts: products,
      deliveryConfig
    });
    if (prepared.error) {
      return res.status(prepared.error.status).json({
        success: false,
        message: prepared.error.message
      });
    }

    const { items, subtotalAmount, shippingFee, totalAmount } = prepared;
    const amountPaise = Math.round(Number(totalAmount) * 100);
    const currency = 'INR';

    const razorpay = getRazorpayInstance();
    const receipt = `chk_${String(userId).slice(-8)}_${Date.now()}`;
    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency,
      receipt,
      notes: { userId: String(userId), flow: 'pre_order_checkout' }
    });

    const payment = await Payment.create({
      orderId: null,
      userId,
      provider: 'razorpay',
      providerOrderId: rzpOrder.id,
      amount: amountPaise,
      currency,
      status: 'created',
      checkoutSnapshot: {
        products: items,
        address,
        subtotalAmount,
        shippingFee,
        totalAmount
      },
      raw: rzpOrder
    });

    return res.status(200).json({
      success: true,
      key_id: process.env.RAZORPAY_KEY_ID,
      amount: amountPaise,
      currency,
      razorpayOrderId: rzpOrder.id,
      paymentId: String(payment._id)
    });
  } catch (err) {
    console.error('initiateRazorpayCheckout error:', err.message);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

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
// Verifies signature returned by Razorpay Checkout, then commits (or creates) the order.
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

    let order = payment.orderId
      ? await Order.findOne({ _id: payment.orderId, user: userId })
      : null;

    if (payment.orderId && !order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Idempotency: already finalized
    if (payment.status === 'paid' && order) {
      return res.status(200).json({ success: true, order, alreadyPaid: true });
    }
    if (order && order.paymentStatus === 'paid') {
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
      if (order) {
        order.paymentStatus = 'failed';
        await order.save();
      }
      return res.status(400).json({ success: false, message: 'Invalid payment signature' });
    }

    const orderItems = order ? order.products : payment.checkoutSnapshot?.products;
    if (!order && (!payment.checkoutSnapshot || !Array.isArray(orderItems))) {
      return res.status(400).json({ success: false, message: 'Checkout snapshot missing' });
    }

    // Re-validate stock before committing (TOCTOU guard)
    const stockError = await ensureStockAvailable(Product, orderItems);
    if (stockError) {
      payment.status = 'failed';
      payment.errorDescription = stockError.message;
      await payment.save();
      if (order) {
        order.paymentStatus = 'failed';
        await order.save();
      }
      return res.status(stockError.status).json({
        success: false,
        message: `${stockError.message}. Please contact support for refund.`
      });
    }

    const claimed = await Payment.findOneAndUpdate(
      { _id: payment._id, status: { $ne: 'paid' } },
      {
        $set: {
          providerPaymentId: razorpay_payment_id,
          providerSignature: razorpay_signature,
          status: 'paid'
        }
      },
      { new: true }
    );

    if (!claimed) {
      const freshPayment = await Payment.findById(payment._id);
      const existingOrder = freshPayment?.orderId
        ? await Order.findById(freshPayment.orderId)
        : null;
      return res.status(200).json({ success: true, order: existingOrder, alreadyPaid: true });
    }

    if (order) {
      order.paymentStatus = 'paid';
      await order.save();
    } else {
      order = await createOrderFromSnapshot(userId, payment.checkoutSnapshot);
      claimed.orderId = order._id;
      await claimed.save();
    }

    await decrementStockForOrder(Product, order.products);
    try {
      await Cart.findOneAndDelete({ user: userId });
    } catch (e) {
      // ignore cart clear errors
    }

    await sendOrderConfirmationEmail(order, req.user);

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

    if (event === 'payment.captured' || event === 'payment.authorized') {
      const claimed = await Payment.findOneAndUpdate(
        { _id: payment._id, status: { $nin: TERMINAL_PAYMENT_STATUSES } },
        {
          $set: {
            providerPaymentId: paymentEntity.id,
            method: paymentEntity.method || '',
            status: 'paid',
            raw: paymentEntity
          }
        },
        { new: true }
      );
      if (!claimed) {
        return res.status(200).json({ received: true, idempotent: true });
      }

      let order = claimed.orderId ? await Order.findById(claimed.orderId) : null;
      let orderWasJustConfirmed = false;
      if (!order && claimed.checkoutSnapshot) {
        order = await createOrderFromSnapshot(claimed.userId, claimed.checkoutSnapshot);
        claimed.orderId = order._id;
        await claimed.save();
        orderWasJustConfirmed = true;
        const stockError = await ensureStockAvailable(Product, order.products);
        if (!stockError) {
          await decrementStockForOrder(Product, order.products);
        }
        try {
          await Cart.findOneAndDelete({ user: claimed.userId });
        } catch (e) {
          // ignore
        }
      } else if (order && order.paymentStatus !== 'paid') {
        const stockError = await ensureStockAvailable(Product, order.products);
        order.paymentStatus = 'paid';
        await order.save();
        orderWasJustConfirmed = true;
        if (!stockError) {
          await decrementStockForOrder(Product, order.products);
          try {
            await Cart.findOneAndDelete({ user: order.user });
          } catch (e) {
            // ignore
          }
        }
      }

      if (orderWasJustConfirmed && order) {
        const customer = await User.findById(order.user || claimed.userId).select('name email');
        await sendOrderConfirmationEmail(order, customer);
      }
    } else if (event === 'payment.failed') {
      payment.status = 'failed';
      payment.errorCode = paymentEntity.error_code || '';
      payment.errorDescription = paymentEntity.error_description || '';
      payment.raw = paymentEntity;
      await payment.save();

      if (payment.orderId) {
        const order = await Order.findById(payment.orderId);
        if (order && order.paymentStatus === 'pending') {
          order.paymentStatus = 'failed';
          await order.save();
        }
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
  initiateRazorpayCheckout,
  createRazorpayOrder,
  verifyRazorpayPayment,
  razorpayWebhook,
  refundPayment,
  listPaymentsForOrder
};
