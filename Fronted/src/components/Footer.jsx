import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { FiFacebook, FiInstagram, FiMail, FiMapPin, FiPhone, FiTwitter } from 'react-icons/fi';
import logo from '../assets/logo.png';
import { buildWhatsAppUrl, useWhatsApp } from '../utils/whatsapp.js';

function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState(null);
  const { config: whatsapp } = useWhatsApp();
  const whatsappUrl = whatsapp?.enabled
    ? buildWhatsAppUrl(whatsapp.phoneNumber, whatsapp.defaultMessage)
    : '';
  const year = new Date().getFullYear();

  function handleSubscribe(e) {
    e.preventDefault();
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      setStatus({ type: 'error', msg: 'Please enter a valid email address.' });
      return;
    }
    setStatus({ type: 'success', msg: 'Thanks for subscribing.' });
    setEmail('');
    setTimeout(() => setStatus(null), 3500);
  }

  return (
    <footer className="mt-10 border-t border-slate-200/80 bg-white/70 backdrop-blur">
      <div className="page-container py-10">
        <div className="ui-panel grid grid-cols-1 gap-8 p-6 md:grid-cols-4 md:p-8">
          <div className="flex flex-col gap-4">
            <Link to="/" className="flex items-center gap-3">
              <img src={logo} alt="Shopper logo" className="h-10 w-10 object-contain" />
              <span className="text-xl font-semibold tracking-tight text-slate-900">SHOPPER</span>
            </Link>
            <p className="max-w-sm text-sm text-slate-600">
              Curated essentials for modern wardrobes. Fast shipping, easy returns, and support
              that actually helps.
            </p>
            <div className="mt-2 flex flex-col gap-2 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <FiMapPin className="h-4 w-4" />
                <span>123 Market St, New York</span>
              </div>
              <div className="flex items-center gap-2">
                <FiMail className="h-4 w-4" />
                <a href="mailto:hello@shopper.com" className="hover:text-teal-700">
                  hello@shopper.com
                </a>
              </div>
              <div className="flex items-center gap-2">
                <FiPhone className="h-4 w-4" />
                <a href="tel:+1234567890" className="hover:text-teal-700">
                  +1 (234) 567-890
                </a>
              </div>
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-900">
              Follow
            </h4>
            <ul className="flex flex-col gap-2 text-sm text-slate-600">
              <li>
                <a
                  href="https://facebook.com/yourpage"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-teal-700"
                >
                  <FiFacebook />
                  Facebook
                </a>
              </li>
              <li>
                <a
                  href="https://twitter.com/yourprofile"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-teal-700"
                >
                  <FiTwitter />
                  Twitter
                </a>
              </li>
              <li>
                <a
                  href="https://instagram.com/yourprofile"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-teal-700"
                >
                  <FiInstagram />
                  Instagram
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-900">
              Support
            </h4>
            <ul className="flex flex-col gap-2 text-sm text-slate-600">
              <li>
                <Link to="/privacy" className="hover:text-teal-700">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-teal-700">
                  Help Center
                </Link>
              </li>
              {whatsappUrl ? (
                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 font-medium text-emerald-700 hover:text-emerald-800"
                  >
                    <FaWhatsapp />
                    {whatsapp.buttonLabel || 'Chat on WhatsApp'}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-900">
              Newsletter
            </h4>
            <p className="mb-3 text-sm text-slate-600">Get product drops and discounts. No spam.</p>
            <form onSubmit={handleSubscribe} className="flex w-full items-center gap-2">
              <label htmlFor="footer-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="ui-input"
              />
              <button type="submit" className="ui-btn-primary rounded-xl px-4 py-2 text-sm">
                Subscribe
              </button>
            </form>
            {status ? (
              <p
                className={`mt-3 text-sm font-medium ${status.type === 'success' ? 'text-emerald-700' : 'text-rose-700'}`}
                role="status"
              >
                {status.msg}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-4 px-2 text-sm text-slate-500 md:flex-row">
          <p>(c) {year} SHOPPER. All rights reserved.</p>
          <p>Designed for effortless shopping.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
