import { useEffect, useMemo, useState } from 'react';
import ProductCard from '../components/ProductCard.jsx';
import { ProductGridSkeleton } from '../components/Skeletons.jsx';
import { useProducts } from '../context/ProductContext.jsx';
import { filterProductsBySearch, sortProductsByPrice } from '../utils/productFilters.js';
import heroImage from '../assets/hero_image.png';

function Home() {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState('default');
  const { products, loading, error, loaded, fetchProducts } = useProducts();

  useEffect(() => {
    if (!loaded) {
      fetchProducts();
    }
  }, [loaded, fetchProducts]);

  const categories = useMemo(() => {
    const unique = new Set(products.map((item) => item.category).filter(Boolean));
    return ['all', ...Array.from(unique)];
  }, [products]);

  const visible = useMemo(() => {
    const categoryProducts =
      category === 'all'
        ? products
        : products.filter(
            (item) => item.category && item.category.toLowerCase() === category.toLowerCase()
          );
    return sortProductsByPrice(filterProductsBySearch(categoryProducts, search), sortOrder);
  }, [products, category, search, sortOrder]);

  return (
    <section className="space-y-10">
      <div className="ui-panel relative overflow-hidden bg-[linear-gradient(130deg,#ffffff_0%,#ebf7f4_46%,#fff5dc_100%)] p-6 lg:p-10">
        <div className="pointer-events-none absolute -top-18 -left-10 h-40 w-40 rounded-full bg-teal-200/50 blur-2xl" />
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-6">
            <p className="inline-flex rounded-full bg-white/70 px-3 py-1 text-xs font-bold tracking-[0.2em] text-teal-700 uppercase">
              New season edit
            </p>
            <h1 className="text-4xl leading-tight font-semibold text-slate-900 sm:text-5xl lg:text-6xl">
              Premium styles
              <br />
              for every day
            </h1>
            <p className="max-w-xl text-base text-slate-600">
              Discover carefully selected collections for men, women, and kids.
            </p>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('products');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="ui-btn-primary rounded-full px-6 py-3 text-base"
            >
              Shop latest collection
            </button>
          </div>
          <div className="flex justify-center lg:justify-end">
            <img
              src={heroImage}
              alt="Hero model"
              className="h-[300px] w-auto drop-shadow-2xl sm:h-[380px] lg:h-[500px]"
            />
          </div>
        </div>
      </div>

      <div id="products" className="space-y-4">
        <div>
          <h2 className="text-3xl font-semibold text-slate-900">Explore Products</h2>
          <p className="ui-muted text-sm">Browse the latest catalog synced from your backend.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(10rem,1fr)_minmax(12rem,1fr)]">
          <label className="text-sm font-semibold text-slate-700">
            Search products
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or keyword"
              className="ui-input mt-1"
            />
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="ui-select mt-1 capitalize"
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Sort by
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              className="ui-select mt-1"
            >
              <option value="default">Default</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </label>
        </div>
      </div>

      {loading && !loaded ? (
        <ProductGridSkeleton />
      ) : error ? (
        <p className="ui-alert">{error}</p>
      ) : visible.length === 0 ? (
        <p className="ui-panel p-4 text-sm text-slate-600">No products found.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((product) => (
            <ProductCard key={product._id || product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}

export default Home;
