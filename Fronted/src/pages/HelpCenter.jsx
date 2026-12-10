import { Link } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { buildWhatsAppUrl, useWhatsApp } from '../utils/whatsapp.js';

const faqs = [
  {
    question: '1. How can I track my order?',
    answer: 'Go to My Orders after login to check the latest status and order timeline.',
  },
  {
    question: '2. Can I cancel or modify my order?',
    answer: 'Please contact support quickly after placing the order. Changes depend on shipment status.',
  },
  {
    question: '3. What payment methods are supported?',
    answer: 'Currently, checkout supports Cash on Delivery (COD).',
  },
  {
    question: '4. What if I receive a damaged product?',
    answer: 'Reach out to support with your order ID and product photos for immediate assistance.',
  },
];

function HelpCenter() {
  const { config: whatsapp } = useWhatsApp();
  const whatsappUrl = whatsapp?.enabled
    ? buildWhatsAppUrl(whatsapp.phoneNumber, whatsapp.defaultMessage)
    : '';

  return (
    <section className="space-y-5">
      <div className="ui-panel bg-[linear-gradient(150deg,#ffffff_0%,#fff6df_100%)] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
          Support
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900">Help Center</h1>
        <p className="mt-2 text-sm text-slate-600">
          Need help with orders, account, or checkout? Start with these quick answers.
        </p>
      </div>

      <div className="ui-panel space-y-5 p-6 text-sm leading-6 text-slate-700">
        {faqs.map((item) => (
          <div key={item.question}>
            <h2 className="text-lg font-semibold text-slate-900">{item.question}</h2>
            <p className="mt-1">{item.answer}</p>
          </div>
        ))}

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">Still need help?</p>
          <p className="mt-1 text-slate-600">
            Email us at hello@shopper.com or check your recent order details.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link to="/orders" className="ui-btn-primary inline-flex rounded-xl px-4 py-2 text-sm">
              Go to Orders
            </Link>
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <FaWhatsapp className="h-4 w-4" />
                {whatsapp.buttonLabel || 'Chat on WhatsApp'}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HelpCenter;
