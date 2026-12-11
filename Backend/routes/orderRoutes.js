const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const {
  placeOrder,
  getUserOrders,
  getUserOrderById,
  getAllOrders,
  getOrderById,
  cancelUserOrder,
  updateOrderStatus
} = require('../controllers/orderController');

router.post('/', protect, placeOrder);
router.get('/user', protect, getUserOrders);
router.get('/user/:orderId', protect, getUserOrderById);
router.patch('/:orderId/cancel', protect, cancelUserOrder);
router.patch('/:orderId/status', protect, adminOnly, updateOrderStatus);
router.get('/', protect, adminOnly, getAllOrders);
router.get('/:orderId', protect, adminOnly, getOrderById);

module.exports = router;
