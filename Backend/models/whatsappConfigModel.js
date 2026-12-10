const mongoose = require('mongoose');

const whatsappConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
      immutable: true
    },
    enabled: {
      type: Boolean,
      default: true
    },
    phoneNumber: {
      type: String,
      default: '',
      trim: true
    },
    defaultMessage: {
      type: String,
      default: 'Hi! I have a question about your store.',
      trim: true
    },
    buttonLabel: {
      type: String,
      default: 'Chat on WhatsApp',
      trim: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('WhatsAppConfig', whatsappConfigSchema);
