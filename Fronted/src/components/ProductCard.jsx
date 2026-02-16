import { Link } from 'react-router-dom';
import { getImageUrl } from '../utils/images.js';

const getId = (product) => product?._id || product?.id;

function ProductCard({ product }) {
  const id = getId(product);
  const imageUrl = getImageUrl(product?.image);

  return (
    <div className="ui-panel group overflow-hidden p-3">
      <Link to={id ? `/product/${id}` : '/'} className="block">
        <div className="aspect-[4/5] w-full overflow-hidden rounded-xl bg-slate-100">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product?.name || 'Product'}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              No image
            </div>
          )}
        </div>
        <div className="mt-3 space-y-1.5">
          <p className="inline-flex rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-teal-700">
            {product?.category || 'uncategorized'}
          </p>
          <h3 className="line-clamp-1 text-base font-semibold text-slate-900">
            {product?.name || 'Untitled'}
          </h3>
          <div className="flex items-center gap-2 pt-1 text-sm">
            <span className="text-base font-extrabold text-slate-900">
              Rs. {product?.new_price ?? '--'}
            </span>
            <span className="text-xs font-medium text-slate-400 line-through">
              Rs. {product?.old_price ?? '--'}
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}

export default ProductCard;
