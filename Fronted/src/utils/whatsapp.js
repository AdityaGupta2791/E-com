import { createContext, useContext } from 'react';

export const WhatsAppContext = createContext({
  config: {
    enabled: false,
    phoneNumber: '',
    defaultMessage: 'Hi! I have a question about your store.',
    buttonLabel: 'Chat on WhatsApp',
  },
  loaded: false,
});

export function useWhatsApp() {
  return useContext(WhatsAppContext);
}

export function normalizeWhatsAppDigits(phoneNumber) {
  return String(phoneNumber || '').replace(/\D/g, '');
}

export function buildWhatsAppUrl(phoneNumber, message = '') {
  const digits = normalizeWhatsAppDigits(phoneNumber);
  if (digits.length < 7) return '';
  const base = `https://wa.me/${digits}`;
  const trimmed = String(message || '').trim();
  return trimmed ? `${base}?text=${encodeURIComponent(trimmed)}` : base;
}
