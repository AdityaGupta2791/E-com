const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const { placeOrder, getUserOrders, getAllOrders, cancelUserOrder } = require('../controllers/orderController');

router.post('/', protect, placeOrder);
router.get('/user', protect, getUserOrders);
router.patch('/:orderId/cancel', protect, cancelUserOrder);
router.get('/', protect, adminOnly, getAllOrders);

module.exports = router;
