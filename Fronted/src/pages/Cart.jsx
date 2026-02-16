import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { getImageUrl } from '../utils/images.js';
import { useProducts } from '../context/ProductContext.jsx';

function Cart() {
  const { isAuthed } = useAuth();
  const {
    items,
    loading,
    error,
    fetchCart,
    updateQuantity,
    removeItem,
  } = useCart();
  const { products, loaded, fetchProducts } = useProducts();

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    if (!loaded) {
      fetchProducts();
    }
  }, [loaded, fetchProducts]);

  return (
    <section className="space-y-4">
      <div className="ui-panel p-6">
        <h1 className="text-3xl font-semibold">Cart</h1>
        <p className="mt-1 text-sm text-slate-600">Manage your selected items before checkout.</p>
      </div>

      {loading ? (
        <p className="ui-panel p-4 text-sm text-slate-600">Loading cart...</p>
      ) : error ? (
        <p className="ui-alert">{error}</p>
      ) : items.length === 0 ? (
        <div className="ui-panel space-y-2 p-5">
          <p className="text-sm text-slate-600">Your cart is empty.</p>
          {!isAuthed ? (
            <Link
              to="/login"
              className="text-sm font-semibold text-teal-700 hover:text-teal-800"
            >
              Login to sync cart across devices
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const product =
              item.product ||
              products.find(
                (entry) => entry._id === item.productId || entry.id === item.productId
              );
            const resolvedProductId = product?._id || product?.id || item.productId;
            const imageUrl = getImageUrl(product?.image);
            return (
              <div
                key={`${item.productId}-${item.size || 'nosize'}`}
                className="ui-panel flex flex-wrap items-center gap-4 p-4"
              >
                <Link
                  to={`/product/${resolvedProductId}`}
                  className="flex min-w-0 flex-1 items-center gap-4 rounded-xl p-1 hover:bg-slate-50"
                >
                  <div className="h-22 w-18 overflow-hidden rounded-xl bg-slate-100">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={product?.name || 'Product'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="min-w-40">
                    <p className="text-base font-semibold text-slate-900">
                      {product?.name || 'Product'}
                    </p>
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      {product?.category || 'category'}
                    </p>
                    {item.size ? (
                      <p className="mt-1 text-xs text-slate-500">Size: {item.size}</p>
                    ) : null}
                  </div>
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="h-9 w-9 rounded-lg border border-slate-300 text-sm font-bold hover:border-teal-600 hover:text-teal-700"
                    onClick={() =>
                      updateQuantity(item.productId, item.quantity - 1, item.size)
                    }
                    disabled={item.quantity <= 1}
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    className="h-9 w-9 rounded-lg border border-slate-300 text-sm font-bold hover:border-teal-600 hover:text-teal-700"
                    onClick={() =>
                      updateQuantity(item.productId, item.quantity + 1, item.size)
                    }
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="rounded-lg bg-rose-50 px-3 py-1.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                  onClick={() => removeItem(item.productId, item.size)}
                >
                  Remove
                </button>
              </div>
            );
          })}
          <div className="flex justify-end">
            <Link
              to="/checkout"
              className="ui-btn-primary rounded-xl px-5 py-2.5 text-sm"
            >
              Go to checkout
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

export default Cart;
