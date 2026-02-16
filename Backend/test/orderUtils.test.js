const test = require('node:test');
const assert = require('node:assert/strict');
const {
  computeOrderTotal,
  validateRequestedItem,
  validateProductForOrder,
} = require('../utils/orderUtils');

test('computeOrderTotal sums item prices and quantities', () => {
  const total = computeOrderTotal([
    { price: 500, quantity: 2 },
    { price: 300, quantity: 1 },
  ]);
  assert.equal(total, 1300);
});

test('validateRequestedItem rejects missing productId/quantity', () => {
  assert.equal(
    validateRequestedItem({ quantity: 1 }),
    'Each product must have productId and quantity'
  );
  assert.equal(
    validateRequestedItem({ productId: 'abc' }),
    'Each product must have productId and quantity'
  );
});

test('validateRequestedItem rejects invalid quantity', () => {
  assert.equal(validateRequestedItem({ productId: 'abc', quantity: 0 }), 'Quantity must be at least 1');
  assert.equal(
    validateRequestedItem({ productId: 'abc', quantity: 'x' }),
    'Quantity must be at least 1'
  );
});

test('validateProductForOrder returns product not found', () => {
  const result = validateProductForOrder(null, 'M', 1);
  assert.deepEqual(result, { status: 404, message: 'Product not found' });
});

test('validateProductForOrder returns invalid size', () => {
  const result = validateProductForOrder({ sizes: ['S', 'M'], stock: 10 }, 'L', 1);
  assert.deepEqual(result, { status: 400, message: 'Invalid size' });
});

test('validateProductForOrder returns stock error', () => {
  const result = validateProductForOrder({ sizes: ['L'], stock: 1 }, 'L', 2);
  assert.deepEqual(result, { status: 400, message: 'Not enough stock' });
});

test('validateProductForOrder passes valid input', () => {
  const result = validateProductForOrder({ sizes: ['L'], stock: 5 }, 'L', 2);
  assert.equal(result, null);
});
