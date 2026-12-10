const DeliveryConfig = require('../models/deliveryConfigModel');

const DEFAULT_DELIVERY_CONFIG = {
  shippingFee: 49,
  freeShippingEnabled: true,
  freeShippingThreshold: 499,
  estimatedDeliveryDays: '3-5 business days',
  codEnabled: true,
  deliveryNotes: ''
};

async function getOrCreateDeliveryConfig() {
  const existing = await DeliveryConfig.findOne({ key: 'default' });
  if (existing) return existing;
  return DeliveryConfig.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default', ...DEFAULT_DELIVERY_CONFIG } },
    { new: true, upsert: true }
  );
}

// GET /api/v1/delivery
const getDeliveryConfig = async (req, res) => {
  try {
    const config = await getOrCreateDeliveryConfig();
    return res.status(200).json({ success: true, config });
  } catch (err) {
    console.error('getDeliveryConfig error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// PUT /api/v1/delivery (admin)
const updateDeliveryConfig = async (req, res) => {
  try {
    const {
      shippingFee,
      freeShippingEnabled,
      freeShippingThreshold,
      estimatedDeliveryDays,
      codEnabled,
      deliveryNotes
    } = req.body || {};

    const updates = {};

    if (shippingFee !== undefined) {
      const fee = Number(shippingFee);
      if (!Number.isFinite(fee) || fee < 0) {
        return res.status(400).json({
          success: false,
          message: 'Shipping fee must be a non-negative number'
        });
      }
      updates.shippingFee = fee;
    }

    if (freeShippingEnabled !== undefined) {
      updates.freeShippingEnabled = Boolean(freeShippingEnabled);
    }

    if (freeShippingThreshold !== undefined) {
      const threshold = Number(freeShippingThreshold);
      if (!Number.isFinite(threshold) || threshold < 0) {
        return res.status(400).json({
          success: false,
          message: 'Free shipping threshold must be a non-negative number'
        });
      }
      updates.freeShippingThreshold = threshold;
    }

    if (estimatedDeliveryDays !== undefined) {
      const text = String(estimatedDeliveryDays).trim();
      if (!text) {
        return res.status(400).json({
          success: false,
          message: 'Estimated delivery window is required'
        });
      }
      updates.estimatedDeliveryDays = text.slice(0, 80);
    }

    if (codEnabled !== undefined) {
      updates.codEnabled = Boolean(codEnabled);
    }

    if (deliveryNotes !== undefined) {
      updates.deliveryNotes = String(deliveryNotes).trim().slice(0, 240);
    }

    const config = await DeliveryConfig.findOneAndUpdate(
      { key: 'default' },
      { $set: updates, $setOnInsert: { key: 'default' } },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Delivery configuration updated',
      config
    });
  } catch (err) {
    console.error('updateDeliveryConfig error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  DEFAULT_DELIVERY_CONFIG,
  getOrCreateDeliveryConfig,
  getDeliveryConfig,
  updateDeliveryConfig
};
