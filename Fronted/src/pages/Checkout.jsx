import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useProducts } from '../context/ProductContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { loadRazorpayScript, openRazorpayCheckout } from '../utils/razorpay.js';

const defaultDeliveryConfig = {
  shippingFee: 49,
  freeShippingEnabled: true,
  freeShippingThreshold: 499,
  estimatedDeliveryDays: '3-5 business days',
  codEnabled: true,
  deliveryNotes: '',
};

const initialForm = {
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  paymentMethod: 'cod',
};

function validateAddress(form) {
  const errors = {};
  const textOnly = /^[A-Za-z][A-Za-z\s.-]*$/;
  const hasLetter = /[A-Za-z]/;
  if (form.fullName.trim().length < 2) errors.fullName = 'Enter a valid full name.';
  if (!/^\d{10}$/.test(form.phone.trim())) errors.phone = 'Phone number must be exactly 10 digits.';
  if (form.addressLine1.trim().length < 8) {
    errors.addressLine1 = 'Address is too short.';
  } else if (!hasLetter.test(form.addressLine1.trim())) {
    errors.addressLine1 = 'Address line must include letters, not only numbers.';
  }
  if (form.addressLine2.trim() && !hasLetter.test(form.addressLine2.trim())) {
    errors.addressLine2 = 'Address line must include letters, not only numbers.';
  }
  if (!textOnly.test(form.city.trim()) || form.city.trim().length < 2) {
    errors.city = 'City must contain letters only.';
  }
  if (!textOnly.test(form.state.trim()) || form.state.trim().length < 2) {
    errors.state = 'State must contain letters only.';
  }
  if (!/^[A-Za-z0-9 -]{4,10}$/.test(form.postalCode.trim())) {
    errors.postalCode = 'Enter a valid postal code.';
  }
  if (!textOnly.test(form.country.trim()) || form.country.trim().length < 2) {
    errors.country = 'Country must contain letters only.';
  }
  return errors;
}

function Checkout() {
  const { isAuthed, user } = useAuth();
  const { items, clear, fetchCart } = useCart();
  const { products, loaded, fetchProducts } = useProducts();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deliveryConfig, setDeliveryConfig] = useState(defaultDeliveryConfig);

  useEffect(() => {
    if (!loaded) fetchProducts();
  }, [loaded, fetchProducts]);

  useEffect(() => {
    let active = true;
    api
      .get('/delivery')
      .then((res) => {
        if (!active || !res?.data?.config) return;
        const cfg = { ...defaultDeliveryConfig, ...res.data.config };
        setDeliveryConfig(cfg);
        if (cfg.codEnabled === false) {
          setForm((prev) =>
            prev.paymentMethod === 'cod' ? { ...prev, paymentMethod: 'razorpay' } : prev
          );
        }
      })
      .catch(() => {
        // fallback to defaults if delivery config request fails
      });
    return () => {
      active = false;
    };
  }, []);

  const resolveProduct = (item) =>
    item.product ||
    products.find((entry) => entry._id === item.productId || entry.id === item.productId);

  const subtotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const product = resolveProduct(item);
        const price = Number(product?.new_price || 0);
        return sum + price * Number(item.quantity || 1);
      }, 0),
    [items, products]
  );
  const shipping = useMemo(() => {
    if (subtotal <= 0) return 0;
    if (
      deliveryConfig.freeShippingEnabled &&
      subtotal >= Number(deliveryConfig.freeShippingThreshold || 0)
    ) {
      return 0;
    }
    return Math.max(0, Number(deliveryConfig.shippingFee || 0));
  }, [subtotal, deliveryConfig]);
  const total = subtotal + shipping;

  const errors = useMemo(() => validateAddress(form), [form]);
  const hasErrors = Object.keys(errors).length > 0;
  const shouldShow = (name) => submitted || touched[name];

  if (!isAuthed) {
    return (
      <section className="ui-panel space-y-2 p-6">
        <h1 className="text-3xl font-semibold">Checkout</h1>
        <p className="text-slate-600">Please login to place an order.</p>
        <Link to="/login" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
          Go to login
        </Link>
      </section>
    );
  }

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === 'phone') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setForm((prev) => ({ ...prev, [name]: digitsOnly }));
      return;
    }

    if (name === 'city' || name === 'state' || name === 'country') {
      const lettersOnly = value.replace(/[^A-Za-z\s.-]/g, '');
      setForm((prev) => ({ ...prev, [name]: lettersOnly }));
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleBlur = (event) => {
    setTouched((prev) => ({ ...prev, [event.target.name]: true }));
  };

  const buildAddress = () => ({
    fullName: form.fullName.trim(),
    phone: form.phone.trim(),
    addressLine1: form.addressLine1.trim(),
    addressLine2: form.addressLine2.trim(),
    city: form.city.trim(),
    state: form.state.trim(),
    postalCode: form.postalCode.trim(),
    country: form.country.trim(),
  });

  const finalizeOrder = (message) => {
    clear();
    fetchCart();
    addToast(message, 'success');
    navigate('/orders');
  };

  const payWithRazorpay = async (internalOrderId) => {
    const scriptOk = await loadRazorpayScript();
    if (!scriptOk) {
      throw new Error('Failed to load payment gateway. Check your connection and try again.');
    }

    const initRes = await api.post('/payments/razorpay/order', { orderId: internalOrderId });
    const { key_id, amount, currency, razorpayOrderId } = initRes.data || {};

    return new Promise((resolve, reject) => {
      openRazorpayCheckout({
        keyId: key_id,
        amount,
        currency,
        razorpayOrderId,
        name: 'E-com Store',
        description: `Order #${internalOrderId}`,
        prefill: {
          name: form.fullName.trim() || user?.name || '',
          email: user?.email || '',
          contact: form.phone.trim(),
        },
        onSuccess: async (response) => {
          try {
            await api.post('/payments/razorpay/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            resolve();
          } catch (err) {
            reject(err);
          }
        },
        onDismiss: () => reject(new Error('Payment cancelled. You can retry from your orders page.')),
        onFailure: (resp) => {
          const desc = resp?.error?.description || 'Payment failed.';
          reject(new Error(desc));
        },
      });
    });
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    setError('');

    if (!items.length) {
      setError('Your cart is empty.');
      return;
    }
    if (hasErrors) {
      setError('Please correct the highlighted fields.');
      return;
    }

    setLoading(true);
    try {
      const orderRes = await api.post('/orders', {
        address: buildAddress(),
        paymentMethod: form.paymentMethod,
      });
      const createdOrder = orderRes?.data?.order;

      if (form.paymentMethod === 'razorpay') {
        if (!createdOrder?._id) {
          throw new Error('Order could not be created.');
        }
        await payWithRazorpay(createdOrder._id);
        finalizeOrder('Payment successful. Order placed.');
      } else {
        finalizeOrder('Order placed successfully.');
      }
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Failed to place order.';
      setError(message);
      addToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="ui-panel bg-[linear-gradient(135deg,#ffffff_0%,#ecf8f4_70%,#fff5dc_100%)] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
          Secure checkout
        </p>
        <h1 className="mt-1 text-3xl font-semibold">Shipping & Payment Summary</h1>
        <p className="mt-1 text-sm text-slate-600">
          Fill your delivery details and review totals before placing the order.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <form onSubmit={onSubmit} className="ui-panel space-y-5 p-5 md:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700">
              Full Name
              <input
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                onBlur={handleBlur}
                className="ui-input"
                placeholder="Aditya Gupta"
              />
              {shouldShow('fullName') && errors.fullName ? (
                <span className="text-xs font-medium text-red-600">{errors.fullName}</span>
              ) : null}
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700">
              Phone Number
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                className="ui-input"
                placeholder="9876543210"
                inputMode="numeric"
                maxLength={10}
              />
              {shouldShow('phone') && errors.phone ? (
                <span className="text-xs font-medium text-red-600">{errors.phone}</span>
              ) : null}
            </label>
          </div>

          <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700">
            Address Line 1
            <input
              name="addressLine1"
              value={form.addressLine1}
              onChange={handleChange}
              onBlur={handleBlur}
              className="ui-input"
              placeholder="House no, street, area"
            />
            {shouldShow('addressLine1') && errors.addressLine1 ? (
              <span className="text-xs font-medium text-red-600">{errors.addressLine1}</span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700">
            Address Line 2 (Optional)
            <input
              name="addressLine2"
              value={form.addressLine2}
              onChange={handleChange}
              onBlur={handleBlur}
              className="ui-input"
              placeholder="Landmark, apartment, etc."
            />
            {shouldShow('addressLine2') && errors.addressLine2 ? (
              <span className="text-xs font-medium text-red-600">{errors.addressLine2}</span>
            ) : null}
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700">
              City
              <input
                name="city"
                value={form.city}
                onChange={handleChange}
                onBlur={handleBlur}
                className="ui-input"
                placeholder="New Delhi"
              />
              {shouldShow('city') && errors.city ? (
                <span className="text-xs font-medium text-red-600">{errors.city}</span>
              ) : null}
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700">
              State
              <input
                name="state"
                value={form.state}
                onChange={handleChange}
                onBlur={handleBlur}
                className="ui-input"
                placeholder="Delhi"
              />
              {shouldShow('state') && errors.state ? (
                <span className="text-xs font-medium text-red-600">{errors.state}</span>
              ) : null}
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700">
              Postal Code
              <input
                name="postalCode"
                value={form.postalCode}
                onChange={handleChange}
                onBlur={handleBlur}
                className="ui-input"
                placeholder="110001"
              />
              {shouldShow('postalCode') && errors.postalCode ? (
                <span className="text-xs font-medium text-red-600">{errors.postalCode}</span>
              ) : null}
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700">
              Country
              <input
                name="country"
                value={form.country}
                onChange={handleChange}
                onBlur={handleBlur}
                className="ui-input"
                placeholder="India"
              />
              {shouldShow('country') && errors.country ? (
                <span className="text-xs font-medium text-red-600">{errors.country}</span>
              ) : null}
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-700">Payment Method</p>
            <label
              className={`flex items-start gap-3 rounded-xl border p-3 ${
                deliveryConfig.codEnabled
                  ? 'border-teal-200 bg-teal-50/60'
                  : 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={form.paymentMethod === 'cod'}
                onChange={handleChange}
                disabled={!deliveryConfig.codEnabled}
                className="mt-1"
              />
              <span>
                <span className="block text-sm font-semibold text-slate-900">
                  Cash on Delivery {!deliveryConfig.codEnabled ? '(Unavailable)' : ''}
                </span>
                <span className="block text-xs text-slate-600">
                  {deliveryConfig.codEnabled
                    ? 'Pay in cash when your order is delivered.'
                    : 'Cash on Delivery is currently disabled by the store.'}
                </span>
              </span>
            </label>
            <label className="flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/60 p-3">
              <input
                type="radio"
                name="paymentMethod"
                value="razorpay"
                checked={form.paymentMethod === 'razorpay'}
                onChange={handleChange}
                className="mt-1"
              />
              <span>
                <span className="block text-sm font-semibold text-slate-900">
                  Razorpay (Card / UPI / Netbanking)
                </span>
                <span className="block text-xs text-slate-600">
                  Secure online payment. You will be redirected to Razorpay Checkout.
                </span>
              </span>
            </label>
          </div>

          {error ? <p className="ui-alert">{error}</p> : null}

          <button
            type="submit"
            disabled={loading || !items.length}
            className="ui-btn-primary rounded-xl px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Placing order...' : 'Place order'}
          </button>
        </form>

        <aside className="ui-panel h-fit p-5">
          <h2 className="text-lg font-semibold text-slate-900">Order summary</h2>
          <div className="mt-4 space-y-3 text-sm text-slate-600">
            {items.length === 0 ? (
              <p>Your cart is empty.</p>
            ) : (
              items.map((item) => {
                const product = resolveProduct(item);
                return (
                  <div
                    key={`${item.productId}-${item.size || 'nosize'}`}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate">
                      {product?.name || 'Product'} x {item.quantity}
                      {item.size ? ` (${item.size})` : ''}
                    </span>
                    <span className="font-semibold text-slate-900">
                      Rs. {Number(product?.new_price || 0) * Number(item.quantity || 1)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
          <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>Subtotal</span>
              <span>Rs. {subtotal}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Shipping</span>
              <span>{shipping === 0 ? 'Free' : `Rs. ${shipping}`}</span>
            </div>
            {deliveryConfig.freeShippingEnabled &&
            subtotal > 0 &&
            subtotal < Number(deliveryConfig.freeShippingThreshold || 0) ? (
              <p className="text-xs text-teal-700">
                Add Rs. {Number(deliveryConfig.freeShippingThreshold) - subtotal} more for free
                delivery.
              </p>
            ) : null}
            <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-semibold text-slate-900">
              <span>Total</span>
              <span>Rs. {total}</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">
                Estimated delivery: {deliveryConfig.estimatedDeliveryDays}
              </p>
              {deliveryConfig.deliveryNotes ? (
                <p className="mt-1">{deliveryConfig.deliveryNotes}</p>
              ) : null}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default Checkout;
