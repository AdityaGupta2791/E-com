function computeOrderTotal(items) {
  return (items || []).reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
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

async function ensureStockAvailable(Product, items) {
  for (const item of items || []) {
    const product = await Product.findById(item.productId);
    const error = validateProductForOrder(product, item.size || '', item.quantity);
    if (error) return error;
  }
  return null;
}

module.exports = {
  computeOrderTotal,
  validateRequestedItem,
  validateProductForOrder,
  decrementStockForOrder,
  ensureStockAvailable,
};
