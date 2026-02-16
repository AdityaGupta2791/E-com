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

module.exports = {
  computeOrderTotal,
  validateRequestedItem,
  validateProductForOrder,
};
