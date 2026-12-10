const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const { getDeliveryConfig, updateDeliveryConfig } = require('../controllers/deliveryController');

router.get('/', getDeliveryConfig);
router.put('/', protect, adminOnly, updateDeliveryConfig);

module.exports = router;
