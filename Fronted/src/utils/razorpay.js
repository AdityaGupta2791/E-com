const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

let scriptPromise = null;

export function loadRazorpayScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => {
        scriptPromise = null;
        resolve(false);
      });
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export function openRazorpayCheckout({
  keyId,
  amount,
  currency,
  razorpayOrderId,
  name,
  description,
  prefill,
  theme,
  onSuccess,
  onDismiss,
  onFailure
}) {
  if (!window.Razorpay) {
    throw new Error('Razorpay SDK not loaded');
  }

  const rzp = new window.Razorpay({
    key: keyId,
    amount,
    currency,
    order_id: razorpayOrderId,
    name: name || 'E-com Store',
    description: description || 'Order payment',
    prefill: prefill || {},
    theme: theme || { color: '#0d9488' },
    handler: (response) => {
      if (typeof onSuccess === 'function') onSuccess(response);
    },
    modal: {
      ondismiss: () => {
        if (typeof onDismiss === 'function') onDismiss();
      }
    }
  });

  rzp.on('payment.failed', (response) => {
    if (typeof onFailure === 'function') onFailure(response);
  });

  rzp.open();
  return rzp;
}

export async function executeRazorpayPayment({
  api,
  initEndpoint,
  initPayload,
  description,
  prefill,
  dismissMessage = 'Payment cancelled. No order was placed.',
}) {
  const scriptOk = await loadRazorpayScript();
  if (!scriptOk) {
    throw new Error('Failed to load payment gateway. Check your connection and try again.');
  }

  const initRes = await api.post(initEndpoint, initPayload);
  const { key_id, amount, currency, razorpayOrderId } = initRes.data || {};
  if (!key_id || !razorpayOrderId) {
    throw new Error('Unable to initiate Razorpay payment.');
  }

  return new Promise((resolve, reject) => {
    openRazorpayCheckout({
      keyId: key_id,
      amount,
      currency,
      razorpayOrderId,
      name: 'E-com Store',
      description: description || 'Order payment',
      prefill: prefill || {},
      onSuccess: async (response) => {
        try {
          const verifyRes = await api.post('/payments/razorpay/verify', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          resolve(verifyRes?.data);
        } catch (err) {
          reject(err);
        }
      },
      onDismiss: () => reject(new Error(dismissMessage)),
      onFailure: (resp) => {
        const desc = resp?.error?.description || 'Payment failed.';
        reject(new Error(desc));
      },
    });
  });
}
