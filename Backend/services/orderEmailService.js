const { sendEmail } = require('../providers/resendProvider');

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

function formatMoney(value) {
  const amount = Number(value);
  return `Rs. ${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;
}

function getOrderItems(order) {
  return Array.isArray(order?.products) ? order.products : [];
}

function getOrderTotals(order) {
  const items = getOrderItems(order);
  const calculatedSubtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
  const subtotal = Number(order?.subtotalAmount ?? calculatedSubtotal);
  const shippingFee = Number(order?.shippingFee || 0);
  const total = Number(order?.totalAmount ?? subtotal + shippingFee);
  return { subtotal, shippingFee, total };
}

function getItemRows(order) {
  return getOrderItems(order)
    .map((item) => {
      const name = escapeHtml(item.name || item.productId?.name || 'Product');
      const size = item.size ? ` (Size: ${escapeHtml(item.size)})` : '';
      const quantity = Number(item.quantity || 1);
      const amount = Number(item.price || 0) * quantity;
      return `<tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0">${name}${size}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center">${quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:right">${formatMoney(amount)}</td>
      </tr>`;
    })
    .join('');
}

function getOrderNumber(order) {
  return String(order?._id || '').slice(-8).toUpperCase();
}

function getAddressText(order) {
  const address = order?.address || {};
  return [
    address.addressLine1,
    address.addressLine2,
    [address.city, address.state, address.postalCode].filter(Boolean).join(', '),
    address.country,
  ]
    .filter(Boolean)
    .map(escapeHtml)
    .join('<br>');
}

function getEmailShell({ title, greeting, intro, body }) {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a">
    <div style="max-width:620px;margin:24px auto;padding:0 12px">
      <div style="background:#ffffff;border:1px solid #dbe4e8;border-radius:16px;padding:28px">
        <p style="margin:0;color:#0f766e;font-size:18px;font-weight:700">E-com Store</p>
        <h1 style="margin:20px 0 8px;font-size:24px">${escapeHtml(title)}</h1>
        <p style="margin:0 0 12px">Hi ${escapeHtml(greeting || 'there')},</p>
        <p style="margin:0 0 20px;color:#475569;line-height:1.6">${intro}</p>
        ${body}
        <p style="margin:24px 0 0;color:#64748b;font-size:13px">Thank you for shopping with us.</p>
      </div>
    </div>
  </body>
</html>`;
}

async function sendOrderEmail({ user, subject, title, intro, order, statusMessage = '' }) {
  const recipient = user?.email;
  if (!recipient) {
    console.warn(`[email] Cannot send order ${getOrderNumber(order)} notification: customer email is missing.`);
    return { status: 'skipped', reason: 'missing_recipient' };
  }

  const orderNumber = getOrderNumber(order);
  const items = getItemRows(order);
  const { subtotal, shippingFee, total } = getOrderTotals(order);
  const addressHtml = getAddressText(order);
  const paymentMethod = escapeHtml(String(order?.paymentMethod || 'cod').toUpperCase());
  const tableHtml = `<table role="presentation" style="width:100%;border-collapse:collapse;margin:20px 0">
    <thead><tr>
      <th style="padding:10px 8px;border-bottom:2px solid #cbd5e1;text-align:left">Item</th>
      <th style="padding:10px 8px;border-bottom:2px solid #cbd5e1;text-align:center">Qty</th>
      <th style="padding:10px 8px;border-bottom:2px solid #cbd5e1;text-align:right">Amount</th>
    </tr></thead>
    <tbody>${items}</tbody>
  </table>`;
  const body = `<div style="padding:14px 16px;background:#f8fafc;border-radius:10px">
      <strong>Order #${orderNumber}</strong>
      ${statusMessage ? `<p style="margin:8px 0 0">${statusMessage}</p>` : ''}
    </div>
    ${tableHtml}
    <div style="margin-left:auto;max-width:280px;font-size:14px;line-height:1.8">
      <div>Subtotal: <strong>${formatMoney(subtotal)}</strong></div>
      <div>Shipping: <strong>${shippingFee === 0 ? 'Free' : formatMoney(shippingFee)}</strong></div>
      <div style="border-top:1px solid #cbd5e1;margin-top:8px;padding-top:8px;font-size:16px">Total: <strong>${formatMoney(total)}</strong></div>
    </div>
    <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e2e8f0">
      <strong>Shipping address</strong>
      <p style="margin:8px 0;color:#475569;line-height:1.5">${escapeHtml(order?.address?.fullName || '')}<br>${addressHtml}<br>${escapeHtml(order?.address?.phone || '')}</p>
      <p style="margin:8px 0;color:#475569">Payment method: ${paymentMethod}</p>
    </div>`;
  const html = getEmailShell({
    title,
    greeting: user?.name,
    intro,
    body,
  });
  const text = `${title}\n\nHi ${user?.name || 'there'},\n${intro}\n\nOrder #${orderNumber}\nTotal: ${formatMoney(total)}\nPayment method: ${paymentMethod}`;

  try {
    const result = await sendEmail({ to: recipient, subject, html, text });
    if (result?.skipped) {
      return { status: 'skipped', reason: 'not_configured' };
    }
    console.info(`[email] Sent notification for order ${orderNumber}.`);
    return { status: 'sent' };
  } catch (err) {
    console.error(`[email] Failed order ${orderNumber} notification:`, err.message);
    return { status: 'failed' };
  }
}

function sendOrderConfirmationEmail(order, user) {
  const orderNumber = getOrderNumber(order);
  const paymentMethod = String(order?.paymentMethod || 'cod').toUpperCase();
  return sendOrderEmail({
    order,
    user,
    subject: `Order confirmed - #${orderNumber}`,
    title: 'Your order is confirmed',
    intro: `We have received your ${paymentMethod} order. Here is your order receipt.`,
  });
}

function sendOrderStatusEmail(order, user, status) {
  const orderNumber = getOrderNumber(order);
  const statusCopy = {
    pending: {
      label: 'Pending',
      title: 'Your order is awaiting processing',
      message: 'Your order is pending and will be processed soon.',
    },
    processing: {
      label: 'Being prepared',
      title: 'Your order is being prepared',
      message: 'We have started preparing your order.',
    },
    shipped: {
      label: 'Shipped',
      title: 'Your order has shipped',
      message: 'Your order is on its way.',
    },
    delivered: {
      label: 'Delivered',
      title: 'Your order has been delivered',
      message: 'Your order has been marked delivered. We hope you enjoy your purchase.',
    },
    cancelled: {
      label: 'Cancelled',
      title: 'Your order has been cancelled',
      message: 'Your order has been cancelled. Please contact us if you have questions.',
    },
  }[status];

  if (!statusCopy) {
    return Promise.resolve({ status: 'skipped', reason: 'unsupported_status' });
  }

  return sendOrderEmail({
    user,
    subject: `${statusCopy.label} - order #${orderNumber}`,
    title: statusCopy.title,
    intro: `There is an update to your order #${orderNumber}.`,
    order,
    statusMessage: statusCopy.message,
  });
}

module.exports = { sendOrderConfirmationEmail, sendOrderStatusEmail };
