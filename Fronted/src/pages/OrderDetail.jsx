import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import api from '../api.js';
import OrderInvoice from '../components/OrderInvoice.jsx';
import { OrdersSkeleton } from '../components/Skeletons.jsx';

function OrderDetail() {
  const { orderId } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const loadOrder = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/orders/user/${orderId}`);
        if (isMounted) setOrder(res?.data?.order || null);
      } catch (err) {
        if (!isMounted) return;
        setError(
          err?.response?.data?.message ||
            err?.response?.data?.error ||
            'Failed to load this order.'
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadOrder();
    return () => {
      isMounted = false;
    };
  }, [orderId]);

  useEffect(() => {
    if (!order || !location.state?.autoPrintInvoice) return undefined;
    const timeoutId = window.setTimeout(() => window.print(), 300);
    return () => window.clearTimeout(timeoutId);
  }, [location.state, order]);

  if (loading) return <OrdersSkeleton />;

  if (error || !order) {
    return (
      <section className="ui-panel space-y-3 p-6">
        <h1 className="text-2xl font-semibold text-slate-900">Invoice unavailable</h1>
        <p className="text-sm text-slate-600">{error || 'This order could not be found.'}</p>
        <Link to="/orders" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
          Back to orders
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to="/orders" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
          Back to orders
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="ui-btn-primary rounded-xl px-4 py-2.5 text-sm"
        >
          Download / Print Invoice
        </button>
      </div>
      <OrderInvoice order={order} />
    </section>
  );
}

export default OrderDetail;
