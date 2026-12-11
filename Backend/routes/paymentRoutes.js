const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const {
  initiateRazorpayCheckout,
  createRazorpayOrder,
  verifyRazorpayPayment,
  refundPayment,
  listPaymentsForOrder
} = require('../controllers/paymentController');

// Note: /razorpay/webhook is mounted directly in index.js with a raw body parser,
// before express.json(), so the HMAC signature can be verified on raw bytes.

router.post('/razorpay/checkout', protect, initiateRazorpayCheckout);
router.post('/razorpay/order', protect, createRazorpayOrder);
router.post('/razorpay/verify', protect, verifyRazorpayPayment);
router.get('/order/:orderId', protect, adminOnly, listPaymentsForOrder);
router.post('/:paymentId/refund', protect, adminOnly, refundPayment);

module.exports = router;
