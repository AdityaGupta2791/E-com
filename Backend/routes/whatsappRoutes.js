const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const { getWhatsAppConfig, updateWhatsAppConfig } = require('../controllers/whatsappController');

router.get('/', getWhatsAppConfig);
router.put('/', protect, adminOnly, updateWhatsAppConfig);

module.exports = router;
