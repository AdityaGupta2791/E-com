function computeShippingFee(subtotal, config = {}) {
  const numericSubtotal = Number(subtotal || 0);
  if (!Number.isFinite(numericSubtotal) || numericSubtotal <= 0) {
    return 0;
  }
  const shippingFee = Math.max(0, Number(config?.shippingFee ?? 49));
  const freeShippingEnabled = config?.freeShippingEnabled ?? true;
  const freeShippingThreshold = Math.max(0, Number(config?.freeShippingThreshold ?? 499));

  if (freeShippingEnabled && numericSubtotal >= freeShippingThreshold) {
    return 0;
  }
  return shippingFee;
}

function computeOrderTotal(items, shippingFee = 0) {
  const subtotal = (items || []).reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
  return subtotal + Math.max(0, Number(shippingFee || 0));
}

function validateRequestedItem(item) {
  if (!item || !item.productId || item.quantity == null) {
    return 'Each product must have productId and quantity';
  }
  const quantity = Number(item.quantity);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return 'Quantity must be at least 1';
  }
  return null;
}

function validateProductForOrder(product, size, quantity) {
  if (!product) {
    return { status: 404, message: 'Product not found' };
  }
  if (!Array.isArray(product.sizes) || !product.sizes.includes(size)) {
    return { status: 400, message: 'Invalid size' };
  }
  if (Number(product.stock || 0) < Number(quantity)) {
    return { status: 400, message: 'Not enough stock' };
  }
  return null;
}

async function decrementStockForOrder(Product, items) {
  await Promise.all(
    (items || []).map((item) =>
      Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: -Number(item.quantity || 1) }
      })
    )
  );
}

async function restoreStockForOrder(Product, items) {
  await Promise.all(
    (items || []).map((item) =>
      Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: Number(item.quantity || 1) }
      })
    )
  );
}

async function ensureStockAvailable(Product, items) {
  for (const item of items || []) {
    const product = await Product.findById(item.productId);
    const error = validateProductForOrder(product, item.size || '', item.quantity);
    if (error) return error;
  }
  return null;
}

async function prepareOrderCheckout({
  Cart,
  Product,
  userId,
  requestedProducts,
  deliveryConfig
}) {
  let requestedItems = requestedProducts;
  if (!requestedItems || !Array.isArray(requestedItems) || requestedItems.length === 0) {
    const cart = await Cart.findOne({ user: userId });
    if (!cart || cart.products.length === 0) {
      return { error: { status: 400, message: 'No products provided or no items in cart' } };
    }
    requestedItems = cart.products;
  }

  const items = [];
  for (const entry of requestedItems) {
    const requestError = validateRequestedItem(entry);
    if (requestError) {
      return { error: { status: 400, message: requestError } };
    }

    const quantity = Number(entry.quantity);
    const size = entry.size || '';
    const product = await Product.findById(entry.productId);
    const productError = validateProductForOrder(product, size, quantity);
    if (productError) {
      return { error: productError };
    }

    items.push({
      productId: entry.productId,
      size,
      quantity,
      price: Number(product.new_price || 0),
      name: product.name || ''
    });
  }

  const subtotalAmount = computeOrderTotal(items);
  const shippingFee = computeShippingFee(subtotalAmount, deliveryConfig);
  const totalAmount = computeOrderTotal(items, shippingFee);

  return { items, subtotalAmount, shippingFee, totalAmount };
}

module.exports = {
  computeShippingFee,
  computeOrderTotal,
  validateRequestedItem,
  validateProductForOrder,
  decrementStockForOrder,
  restoreStockForOrder,
  ensureStockAvailable,
  prepareOrderCheckout,
};
