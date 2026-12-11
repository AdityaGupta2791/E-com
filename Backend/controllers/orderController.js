const Order = require('../models/orderModel');
const Cart = require('../models/cartModel');
const Product = require('../models/productModel');
const User = require('../models/userModel');
const {
  decrementStockForOrder,
  restoreStockForOrder,
  prepareOrderCheckout,
} = require('../utils/orderUtils');
const { getOrCreateDeliveryConfig } = require('./deliveryController');
const { sendOrderConfirmationEmail, sendOrderStatusEmail } = require('../services/orderEmailService');

const ALLOWED_ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

// Place an order
const placeOrder = async (req, res) => {
  try {
    const userId = req.user._id;
    const { products, address, paymentMethod = 'cod' } = req.body;

    if (!['cod', 'razorpay'].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method'
      });
    }

    const deliveryConfig = await getOrCreateDeliveryConfig();
    if (paymentMethod === 'cod' && deliveryConfig && deliveryConfig.codEnabled === false) {
      return res.status(400).json({
        success: false,
        message: 'Cash on Delivery is currently unavailable'
      });
    }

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

    // For COD: order is final on creation — paid on delivery.
    // For Razorpay: stock and cart commit only after payment verification.
    const order = new Order({
      user: userId,
      products: items,
      subtotalAmount,
      shippingFee,
      totalAmount,
      address,
      paymentMethod,
      paymentStatus: 'pending'
    });

    await order.save();

    if (paymentMethod === 'cod') {
      try {
        await Cart.findOneAndDelete({ user: userId });
      } catch (e) {
        // ignore cart clearing errors
      }
      await decrementStockForOrder(Product, items);
    }

    if (paymentMethod === 'cod') {
      await sendOrderConfirmationEmail(order, req.user);
    }

    return res.status(201).json({
      success: true,
      order
    });
  } catch (err) {
    console.error('placeOrder error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// Get orders for the logged-in user
const getUserOrders = async (req, res) => {
  try {
    const userId = req.user._id;
    const orders = await Order.find({ user: userId }).populate('products.productId').sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      orders
    });
  } catch (err) {
    console.error('getUserOrders error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// Get one order belonging to the logged-in user
const getUserOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.orderId, user: req.user._id })
      .populate('products.productId');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    return res.status(200).json({ success: true, order });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    console.error('getUserOrderById error:', err.message);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

// Get one order by id (admin only)
const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId)
      .populate('user', '-password')
      .populate('products.productId');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    return res.status(200).json({ success: true, order });
  } catch (err) {
    console.error('getOrderById error:', err.message);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

// Get all orders (admin only)
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().populate('user', '-password').populate('products.productId').sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      orders
    });
  } catch (err) {
    console.error('getAllOrders error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// Cancel a user order if it is not shipped yet
const cancelUserOrder = async (req, res) => {
  try {
    const userId = req.user._id;
    const { orderId } = req.params;

    const order = await Order.findOne({ _id: orderId, user: userId });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.orderStatus === 'cancelled') {
      await order.populate('products.productId');
      return res.status(200).json({
        success: true,
        message: 'Order already cancelled',
        order
      });
    }

    if (!['pending', 'processing'].includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Order can only be cancelled before shipment'
      });
    }

    // Restore stock only when it was actually deducted:
    //  - COD orders deduct on placement
    //  - Razorpay orders deduct on payment verification (paymentStatus === 'paid')
    const stockWasDeducted =
      order.paymentMethod === 'cod' || order.paymentStatus === 'paid';

    if (stockWasDeducted) {
      await restoreStockForOrder(Product, order.products);
    }

    order.orderStatus = 'cancelled';
    await order.save();
    await order.populate('products.productId');

    return res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      order
    });
  } catch (err) {
    console.error('cancelUserOrder error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// Update order status (admin only)
const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { orderStatus } = req.body || {};

    if (!ALLOWED_ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order status'
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.orderStatus === orderStatus) {
      await order.populate('user', '-password');
      await order.populate('products.productId');
      return res.status(200).json({
        success: true,
        message: 'Order status updated',
        order
      });
    }

    if (order.orderStatus === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cancelled orders cannot change status'
      });
    }

    if (orderStatus === 'cancelled') {
      const stockWasDeducted =
        order.paymentMethod === 'cod' || order.paymentStatus === 'paid';
      if (stockWasDeducted) {
        await restoreStockForOrder(Product, order.products);
      }
    }

    if (
      orderStatus === 'delivered' &&
      order.paymentMethod === 'cod' &&
      order.paymentStatus === 'pending'
    ) {
      order.paymentStatus = 'paid';
    }

    order.orderStatus = orderStatus;
    await order.save();
    const customer = await User.findById(order.user).select('name email');
    await order.populate('user', '-password');
    await order.populate('products.productId');

    const emailNotification = await sendOrderStatusEmail(order, customer, orderStatus);

    return res.status(200).json({
      success: true,
      message: 'Order status updated',
      emailNotification,
      order
    });
  } catch (err) {
    console.error('updateOrderStatus error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

module.exports = {
  placeOrder,
  getUserOrders,
  getUserOrderById,
  getAllOrders,
  getOrderById,
  cancelUserOrder,
  updateOrderStatus
};
