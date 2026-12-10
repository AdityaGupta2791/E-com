const WhatsAppConfig = require('../models/whatsappConfigModel');

const DEFAULT_WHATSAPP_CONFIG = {
  enabled: true,
  phoneNumber: '',
  defaultMessage: 'Hi! I have a question about your store.',
  buttonLabel: 'Chat on WhatsApp'
};

function normalizeWhatsAppPhone(input) {
  return String(input || '').replace(/\D/g, '');
}

async function getOrCreateWhatsAppConfig() {
  const existing = await WhatsAppConfig.findOne({ key: 'default' });
  if (existing) return existing;
  return WhatsAppConfig.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default', ...DEFAULT_WHATSAPP_CONFIG } },
    { new: true, upsert: true }
  );
}

// GET /api/v1/whatsapp
const getWhatsAppConfig = async (req, res) => {
  try {
    const config = await getOrCreateWhatsAppConfig();
    return res.status(200).json({ success: true, config });
  } catch (err) {
    console.error('getWhatsAppConfig error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// PUT /api/v1/whatsapp (admin)
const updateWhatsAppConfig = async (req, res) => {
  try {
    const { enabled, phoneNumber, defaultMessage, buttonLabel } = req.body || {};
    const existing = await getOrCreateWhatsAppConfig();

    const nextEnabled = enabled !== undefined ? Boolean(enabled) : existing.enabled;
    const nextPhone =
      phoneNumber !== undefined ? normalizeWhatsAppPhone(phoneNumber) : existing.phoneNumber;

    if (nextPhone && (nextPhone.length < 7 || nextPhone.length > 15)) {
      return res.status(400).json({
        success: false,
        message: 'WhatsApp phone number must be 7 to 15 digits including country code'
      });
    }

    if (nextEnabled && !nextPhone) {
      return res.status(400).json({
        success: false,
        message: 'Enter a WhatsApp phone number (with country code) before enabling'
      });
    }

    const updates = {
      enabled: nextEnabled,
      phoneNumber: nextPhone
    };

    if (defaultMessage !== undefined) {
      updates.defaultMessage = String(defaultMessage).trim().slice(0, 300);
    }

    if (buttonLabel !== undefined) {
      const label = String(buttonLabel).trim().slice(0, 40);
      updates.buttonLabel = label || DEFAULT_WHATSAPP_CONFIG.buttonLabel;
    }

    const config = await WhatsAppConfig.findOneAndUpdate(
      { key: 'default' },
      { $set: updates, $setOnInsert: { key: 'default' } },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'WhatsApp settings updated',
      config
    });
  } catch (err) {
    console.error('updateWhatsAppConfig error:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  DEFAULT_WHATSAPP_CONFIG,
  normalizeWhatsAppPhone,
  getOrCreateWhatsAppConfig,
  getWhatsAppConfig,
  updateWhatsAppConfig
};
