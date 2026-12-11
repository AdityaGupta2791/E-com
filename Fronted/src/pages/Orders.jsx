import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { getImageUrl } from '../utils/images.js';
import { OrdersSkeleton } from '../components/Skeletons.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { executeRazorpayPayment } from '../utils/razorpay.js';

const orderSteps = ['pending', 'processing', 'shipped', 'delivered'];

function getStepIndex(status) {
  const idx = orderSteps.indexOf(status);
  return idx === -1 ? 0 : idx;
}

function Orders() {
  const { isAuthed, user } = useAuth();
  const { fetchCart } = useCart();
  const { addToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [retryingId, setRetryingId] = useState('');

  useEffect(() => {
    let isMounted = true;
    const loadOrders = async () => {
      if (!isAuthed) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get('/orders/user');
        if (!isMounted) return;
        setOrders(res?.data?.orders || []);
      } catch {
        if (!isMounted) return;
        setError('Failed to load orders.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadOrders();
    return () => {
      isMounted = false;
    };
  }, [isAuthed]);

  const canCancel = (status) => status === 'pending' || status === 'processing';
  const canRetryPayment = (order) =>
    order?.paymentMethod === 'razorpay' &&
    ['pending', 'failed'].includes(order?.paymentStatus) &&
    order?.orderStatus !== 'cancelled';

  const retryPayment = async (order) => {
    setError('');
    setRetryingId(order._id);
    try {
      const verifyData = await executeRazorpayPayment({
        api,
        initEndpoint: '/payments/razorpay/order',
        initPayload: { orderId: order._id },
        description: `Order #${order._id.slice(-6)}`,
        prefill: {
          name: order?.address?.fullName || user?.name || '',
          email: user?.email || '',
          contact: order?.address?.phone || '',
        },
        dismissMessage: 'Payment cancelled. You can complete it anytime before cancellation.',
      });
      if (verifyData?.order?._id) {
        setOrders((prev) =>
          prev.map((entry) =>
            entry._id === verifyData.order._id
              ? { ...entry, paymentStatus: verifyData.order.paymentStatus }
              : entry
          )
        );
      } else {
        const res = await api.get('/orders/user');
        setOrders(res?.data?.orders || []);
      }
      fetchCart();
      addToast('Payment successful. Order confirmed.', 'success');
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Payment failed.';
      addToast(message, 'error');
    } finally {
      setRetryingId('');
    }
  };

  const cancelOrder = async (orderId) => {
    setError('');
    setCancellingId(orderId);
    try {
      const res = await api.patch(`/orders/${orderId}/cancel`);
      const updated = res?.data?.order;
      if (updated?._id) {
        setOrders((prev) => prev.map((entry) => (entry._id === updated._id ? updated : entry)));
      }
      addToast(res?.data?.message || 'Order cancelled successfully.', 'success');
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Failed to cancel order.';
      setError(message);
      addToast(message, 'error');
    } finally {
      setCancellingId('');
    }
  };

  if (!isAuthed) {
    return (
      <section className="ui-panel space-y-2 p-6">
        <h1 className="text-3xl font-semibold">Orders</h1>
        <p className="text-slate-600">Please login to view your orders.</p>
        <Link to="/login" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
          Go to login
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="ui-panel p-6">
        <h1 className="text-3xl font-semibold">My Orders</h1>
        <p className="mt-1 text-sm text-slate-600">Track your recent purchases.</p>
      </div>

      {loading ? (
        <OrdersSkeleton />
      ) : error ? (
        <p className="ui-alert">{error}</p>
      ) : orders.length === 0 ? (
        <p className="ui-panel p-4 text-sm text-slate-600">No orders yet.</p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="ui-panel p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    Order #{order._id?.slice(-6)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                  <p
                    className={`text-xs font-semibold uppercase ${
                      order.paymentStatus === 'failed'
                        ? 'text-rose-600'
                        : order.paymentStatus === 'paid'
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    Payment: {order.paymentStatus || 'pending'} ({order.paymentMethod || 'cod'})
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/orders/${order._id}`}
                    state={{ autoPrintInvoice: true }}
                    className="ui-btn-outline rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide"
                  >
                    Download / Print Invoice
                  </Link>
                  {canRetryPayment(order) ? (
                    <button
                      type="button"
                      disabled={retryingId === order._id}
                      onClick={() => retryPayment(order)}
                      className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {retryingId === order._id
                        ? 'Opening Razorpay...'
                        : order.paymentStatus === 'failed'
                        ? 'Retry payment'
                        : 'Complete payment'}
                    </button>
                  ) : null}
                  {canCancel(order.orderStatus) ? (
                    <button
                      type="button"
                      disabled={cancellingId === order._id}
                      onClick={() => cancelOrder(order._id)}
                      className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {cancellingId === order._id ? 'Cancelling...' : 'Cancel order'}
                    </button>
                  ) : order.orderStatus === 'cancelled' ? (
                    <span className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-rose-700">
                      Order was cancelled
                    </span>
                  ) : null}
                </div>
              </div>
              {order.orderStatus !== 'cancelled' ? (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Order timeline
                  </p>
                  <div className="grid gap-2 sm:grid-cols-4">
                    {orderSteps.map((step, idx) => {
                      const activeIndex = getStepIndex(order.orderStatus || 'pending');
                      const isDone = idx <= activeIndex;
                      return (
                        <div key={step} className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              isDone ? 'bg-teal-600' : 'bg-slate-300'
                            }`}
                          />
                          <span
                            className={`text-xs font-semibold uppercase tracking-wide ${
                              isDone ? 'text-teal-700' : 'text-slate-500'
                            }`}
                          >
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
                {order.products?.map((item) => {
                  const product = item.productId;
                  const imageUrl = getImageUrl(product?.image);
                  return (
                    <div
                      key={`${order._id}-${item.productId?._id || item.productId}`}
                      className="flex items-center gap-3"
                    >
                      <div className="h-12 w-10 overflow-hidden rounded bg-slate-100">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={product?.name || 'Product'}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[10px] text-slate-400">
                            No image
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">
                          {item.name || product?.name || 'Product'}
                        </p>
                        {item.size ? (
                          <p className="text-xs text-slate-500">Size: {item.size}</p>
                        ) : null}
                        <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                      </div>
                      <p className="text-sm font-semibold text-slate-800">Rs. {item.price}</p>
                    </div>
                  );
                })}
                <div className="mt-3 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-3">
                  {order.shippingFee != null ? (
                    <span className="text-xs text-slate-500">
                      Shipping: {order.shippingFee === 0 ? 'Free' : `Rs. ${order.shippingFee}`}
                    </span>
                  ) : null}
                  <div className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">
                    Total: Rs. {order.totalAmount}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default Orders;
