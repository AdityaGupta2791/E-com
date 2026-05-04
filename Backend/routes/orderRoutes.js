const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const { placeOrder, getUserOrders, getAllOrders, getOrderById, cancelUserOrder } = require('../controllers/orderController');

router.post('/', protect, placeOrder);
router.get('/user', protect, getUserOrders);
router.patch('/:orderId/cancel', protect, cancelUserOrder);
router.get('/', protect, adminOnly, getAllOrders);
router.get('/:orderId', protect, adminOnly, getOrderById);

module.exports = router;
