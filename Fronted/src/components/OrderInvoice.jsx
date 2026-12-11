function formatMoney(value) {
  const amount = Number(value);
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return `Rs. ${safeAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
}

function OrderInvoice({ order }) {
  const products = Array.isArray(order?.products) ? order.products : [];
  const address = order?.address || {};
  const calculatedSubtotal = products.reduce(
    (total, item) => total + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
  const subtotal = Number(order?.subtotalAmount ?? calculatedSubtotal);
  const shippingFee = Number(order?.shippingFee || 0);
  const total = Number(order?.totalAmount ?? subtotal + shippingFee);
  const addressLines = [
    address.addressLine1,
    address.addressLine2,
    [address.city, address.state, address.postalCode].filter(Boolean).join(', '),
    address.country,
  ].filter(Boolean);

  return (
    <article className="ui-panel print-invoice mx-auto w-full max-w-3xl bg-white p-6 sm:p-10">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xl font-extrabold tracking-tight text-teal-800">E-com Store</p>
          <p className="mt-1 text-sm text-slate-500">Order invoice</p>
        </div>
        <div className="text-left sm:text-right">
          <h1 className="text-3xl font-bold uppercase tracking-wide text-slate-900">Invoice</h1>
          <p className="mt-1 break-all text-sm text-slate-600">Order #{order?._id}</p>
          <p className="text-sm text-slate-600">{formatDate(order?.createdAt)}</p>
        </div>
      </header>

      <div className="grid gap-6 border-b border-slate-200 py-6 sm:grid-cols-2">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Ship to</h2>
          <p className="mt-2 font-semibold text-slate-900">{address.fullName || 'Customer'}</p>
          {addressLines.map((line, index) => (
            <p key={`${line}-${index}`} className="text-sm text-slate-600">
              {line}
            </p>
          ))}
          {address.phone ? <p className="mt-1 text-sm text-slate-600">{address.phone}</p> : null}
        </div>
        <div className="sm:text-right">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Payment details
          </h2>
          <p className="mt-2 text-sm text-slate-700">
            Method: <span className="font-semibold uppercase">{order?.paymentMethod || 'cod'}</span>
          </p>
          <p className="text-sm text-slate-700">
            Payment status:{' '}
            <span className="font-semibold capitalize">{order?.paymentStatus || 'pending'}</span>
          </p>
          <p className="text-sm text-slate-700">
            Order status:{' '}
            <span className="font-semibold capitalize">{order?.orderStatus || 'pending'}</span>
          </p>
        </div>
      </div>

      <div className="overflow-x-auto py-6">
        <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th className="pb-3 pr-3 font-bold">Item</th>
              <th className="pb-3 px-3 text-center font-bold">Qty</th>
              <th className="pb-3 px-3 text-right font-bold">Unit price</th>
              <th className="pb-3 pl-3 text-right font-bold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {products.map((item, index) => {
              const quantity = Number(item.quantity || 1);
              const price = Number(item.price || 0);
              return (
                <tr key={`${order?._id}-${index}`} className="border-b border-slate-100">
                  <td className="py-4 pr-3">
                    <p className="font-semibold text-slate-900">
                      {item.name || item.productId?.name || 'Product'}
                    </p>
                    {item.size ? (
                      <p className="mt-0.5 text-xs text-slate-500">Size: {item.size}</p>
                    ) : null}
                  </td>
                  <td className="px-3 py-4 text-center text-slate-700">{quantity}</td>
                  <td className="px-3 py-4 text-right text-slate-700">{formatMoney(price)}</td>
                  <td className="py-4 pl-3 text-right font-semibold text-slate-900">
                    {formatMoney(price * quantity)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="ml-auto w-full max-w-xs space-y-2 border-t border-slate-200 pt-4 text-sm">
        <div className="flex justify-between gap-4 text-slate-600">
          <span>Subtotal</span>
          <span>{formatMoney(subtotal)}</span>
        </div>
        <div className="flex justify-between gap-4 text-slate-600">
          <span>Shipping</span>
          <span>{shippingFee === 0 ? 'Free' : formatMoney(shippingFee)}</span>
        </div>
        <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900">
          <span>Total</span>
          <span>{formatMoney(total)}</span>
        </div>
      </div>

      <p className="mt-10 border-t border-slate-200 pt-5 text-center text-xs text-slate-500">
        Thank you for shopping with E-com Store.
      </p>
    </article>
  );
}

export default OrderInvoice;
