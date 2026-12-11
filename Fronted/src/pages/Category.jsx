import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { ProductGridSkeleton } from '../components/Skeletons.jsx';
import { useProducts } from '../context/ProductContext.jsx';
import { filterProductsBySearch, sortProductsByPrice } from '../utils/productFilters.js';

const normalizeCategory = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');

function Category() {
  const { category } = useParams();
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState('default');
  const { products, loading, error, loaded, fetchProducts } = useProducts();

  useEffect(() => {
    if (!loaded) {
      fetchProducts();
    }
  }, [category, loaded, fetchProducts]);

  const visible = useMemo(() => {
    const target = normalizeCategory(category);
    const targetSingular = target.endsWith('s') ? target.slice(0, -1) : target;
    const categoryProducts = products.filter((item) => {
      const current = normalizeCategory(item.category);
      return current === target || current === targetSingular;
    });
    return sortProductsByPrice(filterProductsBySearch(categoryProducts, search), sortOrder);
  }, [products, category, search, sortOrder]);

  return (
    <section className="space-y-6">
      <div className="ui-panel bg-white/85 p-6">
        <h1 className="text-3xl font-semibold capitalize text-slate-900">{category} Collection</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search this collection and sort products by price.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(13rem,0.45fr)]">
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

export default Category;
