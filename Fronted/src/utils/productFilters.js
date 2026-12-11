export function filterProductsBySearch(products, searchQuery) {
  const query = String(searchQuery || '').trim().toLowerCase();
  if (!query) return products;

  return products.filter((product) =>
    [product?.name, product?.description, product?.category].some((value) =>
      String(value || '').toLowerCase().includes(query)
    )
  );
}

export function sortProductsByPrice(products, sortOrder) {
  if (!['price-asc', 'price-desc'].includes(sortOrder)) return products;

  const direction = sortOrder === 'price-asc' ? 1 : -1;
  return [...products].sort((left, right) => {
    const leftPrice = Number(left?.new_price);
    const rightPrice = Number(right?.new_price);
    const leftHasPrice = Number.isFinite(leftPrice);
    const rightHasPrice = Number.isFinite(rightPrice);

    if (!leftHasPrice && !rightHasPrice) return 0;
    if (!leftHasPrice) return 1;
    if (!rightHasPrice) return -1;
    return direction * (leftPrice - rightPrice);
  });
}
