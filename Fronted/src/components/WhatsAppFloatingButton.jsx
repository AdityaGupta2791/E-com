import { FaWhatsapp } from 'react-icons/fa';
import { buildWhatsAppUrl, useWhatsApp } from '../utils/whatsapp.js';

function WhatsAppFloatingButton() {
  const { config } = useWhatsApp();
  const href = config?.enabled
    ? buildWhatsAppUrl(config.phoneNumber, config.defaultMessage)
    : '';

  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={config.buttonLabel || 'Chat on WhatsApp'}
      className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-900/20 transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2"
    >
      <FaWhatsapp className="h-5 w-5 shrink-0" />
      <span className="hidden sm:inline">{config.buttonLabel || 'Chat on WhatsApp'}</span>
    </a>
  );
}

export default WhatsAppFloatingButton;
