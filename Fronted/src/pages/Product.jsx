import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { getImageUrl } from '../utils/images.js';
import api from '../api.js';
import { useCart } from '../context/CartContext.jsx';
import { ProductDetailSkeleton } from '../components/Skeletons.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { buildWhatsAppUrl, useWhatsApp } from '../utils/whatsapp.js';

function Product() {
  const { id } = useParams();
  const { addItem, loading: cartLoading, error: cartError } = useCart();
  const { addToast } = useToast();
  const { config: whatsapp } = useWhatsApp();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSize, setSelectedSize] = useState('');

  useEffect(() => {
    let isMounted = true;
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/products/${id}`);
        if (!isMounted) return;
        const found = res?.data?.product || null;
        setProduct(found);
      } catch (err) {
        if (!isMounted) return;
        const message =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          'Failed to load product.';
        setError(message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    setSelectedSize('');
  }, [product?._id]);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (error) {
    return <p className="ui-alert">{error}</p>;
  }

  if (!product) {
    return (
      <section className="ui-panel space-y-3 p-6">
        <h1 className="text-2xl font-semibold">Product not found</h1>
        <Link to="/" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
          Go back to products
        </Link>
      </section>
    );
  }

  const imageUrl = getImageUrl(product.image);
  const sizes = Array.isArray(product.sizes) ? product.sizes : [];
  const productUrl = typeof window !== 'undefined' ? window.location.href : '';
  const productInquiry = `Hi! I have a question about "${product.name}" (Rs. ${product.new_price})${
    selectedSize ? `, Size: ${selectedSize}` : ''
  }${productUrl ? ` - ${productUrl}` : ''}`;
  const whatsappUrl = whatsapp?.enabled
    ? buildWhatsAppUrl(whatsapp.phoneNumber, productInquiry)
    : '';

  return (
    <section className="grid gap-8 lg:grid-cols-[auto_1fr]">
      <div className="flex gap-4">
        <div className="hidden flex-col gap-3 sm:flex">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-20 w-16 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
            >
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={`${product.name} thumb ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
          ))}
        </div>
        <div className="ui-panel overflow-hidden p-3">
          <div className="aspect-[4/5] w-[460px] max-w-full rounded-xl bg-slate-100">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No image
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="ui-panel space-y-5 bg-white/95 p-6">
        <div>
          <p className="inline-flex rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold uppercase text-teal-700">
            {product.category}
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">{product.name}</h1>
          <p className="mt-2 text-sm text-slate-600">
            Stock: {product.stock > 0 ? `${product.stock} available` : 'Out of stock'}
          </p>
        </div>
        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-extrabold text-slate-900">
            Rs. {product.new_price}
          </span>
          <span className="text-sm font-medium text-slate-400 line-through">
            Rs. {product.old_price}
          </span>
        </div>
        <p className="text-sm leading-6 text-slate-600">
          {product.description || 'No description available.'}
        </p>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-900">Select Size</p>
          {sizes.length === 0 ? (
            <p className="text-sm text-slate-600">Sizes not configured.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`h-10 min-w-12 rounded-xl border px-3 text-sm font-bold ${
                    selectedSize === size
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-white text-slate-900 hover:border-teal-700 hover:text-teal-700'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="ui-btn-primary rounded-xl px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            disabled={cartLoading || product.stock <= 0 || sizes.length === 0}
            onClick={() => {
              if (!selectedSize) {
                addToast('Please select product size.', 'error');
                return;
              }
              addItem(product._id, 1, selectedSize);
            }}
          >
            {product.stock <= 0 ? 'Out of stock' : 'Add to cart'}
          </button>
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              <FaWhatsapp className="h-4 w-4" />
              Ask on WhatsApp
            </a>
          ) : null}
        </div>
        {cartError ? <p className="text-sm font-medium text-red-600">{cartError}</p> : null}
      </div>
    </section>
  );
}

export default Product;
