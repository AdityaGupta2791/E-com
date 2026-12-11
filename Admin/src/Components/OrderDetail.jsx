import { useEffect, useState, useCallback } from "react"
import PropTypes from "prop-types"
import { useParams, useNavigate } from "react-router-dom"
import api from "../api"
import { useToast } from "../utils/ToastProvider"

const paymentStatusStyles = {
  paid: "bg-green-100 text-green-700",
  pending: "bg-yellow-100 text-yellow-700",
  failed: "bg-red-100 text-red-700",
  refunded: "bg-gray-200 text-gray-700",
}

const orderStatusStyles = {
  pending: "bg-yellow-100 text-yellow-700",
  processing: "bg-blue-100 text-blue-700",
  shipped: "bg-indigo-100 text-indigo-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
}

const Badge = ({ value, palette }) => {
  const cls = palette[value] || "bg-gray-100 text-gray-700"
  return (
    <span className={`inline-block px-2 py-1 rounded text-xs capitalize font-medium ${cls}`}>
      {value || "—"}
    </span>
  )
}

Badge.propTypes = {
  value: PropTypes.string,
  palette: PropTypes.object.isRequired,
}

const Section = ({ title, children, action }) => (
  <div className="bg-white rounded-lg shadow-sm p-5">
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
        {title}
      </h2>
      {action}
    </div>
    {children}
  </div>
)

Section.propTypes = {
  title: PropTypes.string.isRequired,
  children: PropTypes.node,
  action: PropTypes.node,
}

const orderStatusOptions = ["pending", "processing", "shipped", "delivered", "cancelled"]

const OrderDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [order, setOrder] = useState(null)
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [statusDraft, setStatusDraft] = useState("pending")
  const [statusSaving, setStatusSaving] = useState(false)
  const [refundOpen, setRefundOpen] = useState(false)
  const [refundLoading, setRefundLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [orderRes, paymentsRes] = await Promise.all([
        api.get(`/orders/${id}`),
        api.get(`/payments/order/${id}`),
      ])
      const loadedOrder = orderRes?.data?.order || null
      setOrder(loadedOrder)
      setStatusDraft(loadedOrder?.orderStatus || "pending")
      setPayments(paymentsRes?.data?.payments || [])
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load order")
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const updateOrderStatus = async () => {
    if (!order || statusDraft === order.orderStatus) return
    setStatusSaving(true)
    try {
      const res = await api.patch(`/orders/${id}/status`, { orderStatus: statusDraft })
      if (res?.data?.order) {
        setOrder(res.data.order)
        setStatusDraft(res.data.order.orderStatus)
      }
      const emailStatus = res?.data?.emailNotification?.status
      if (emailStatus === "sent") {
        showToast("Order status updated and customer emailed")
      } else if (emailStatus === "failed") {
        showToast("Order status updated, but email failed. Check the backend logs.")
      } else if (emailStatus === "skipped") {
        showToast("Order status updated, but email was skipped. Check customer email and Resend config.")
      } else if (!emailStatus) {
        showToast("Order updated, but backend returned no email result. Restart the latest backend.")
      } else {
        showToast("Order status updated")
      }
    } catch (err) {
      showToast(err?.response?.data?.message || "Failed to update order status")
    } finally {
      setStatusSaving(false)
    }
  }

  const paidPayment = payments.find((p) => p.status === "paid")
  const isRefundable =
    order?.paymentMethod === "razorpay" && order?.paymentStatus === "paid" && paidPayment

  const confirmRefund = async () => {
    if (!paidPayment) return
    setRefundLoading(true)
    try {
      await api.post(`/payments/${paidPayment._id}/refund`)
      showToast("Refund processed")
      setRefundOpen(false)
      await load()
    } catch (err) {
      showToast(err?.response?.data?.message || "Refund failed")
    } finally {
      setRefundLoading(false)
    }
  }

  if (loading) {
    return <div className="px-6 md:px-10 py-6">Loading...</div>
  }
  if (error) {
    return (
      <div className="px-6 md:px-10 py-6">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => navigate("/dashboard/orders")}
          className="mt-3 text-sm text-blue-600 hover:underline"
        >
          ← Back to orders
        </button>
      </div>
    )
  }
  if (!order) return null

  const formatRupees = (paise) => `₹${(Number(paise || 0) / 100).toFixed(2)}`

  return (
    <div className="px-6 md:px-10 py-6 space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/dashboard/orders")}
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          ← Orders
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-5 flex items-start justify-between flex-wrap gap-3">
        <div>
          <p className="text-xs text-gray-500 uppercase">Order</p>
          <p className="font-mono text-sm break-all">{order._id}</p>
          <p className="text-xs text-gray-500 mt-1">
            Placed on {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge value={order.paymentStatus} palette={paymentStatusStyles} />
          <Badge value={order.orderStatus} palette={orderStatusStyles} />
          <div className="flex items-center gap-2 ml-2">
            <select
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value)}
              disabled={statusSaving || order.orderStatus === "cancelled"}
              className="rounded border border-gray-300 bg-white px-2.5 py-1 text-xs capitalize focus:border-red-400 focus:outline-none disabled:opacity-50"
            >
              {orderStatusOptions.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={updateOrderStatus}
              disabled={
                statusSaving ||
                order.orderStatus === "cancelled" ||
                statusDraft === order.orderStatus
              }
              className="rounded bg-red-500 px-3 py-1 text-xs font-medium text-white hover:bg-red-600 disabled:opacity-50"
            >
              {statusSaving ? "Updating..." : "Update Status"}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Section title="Customer">
          <p className="font-medium">{order?.user?.name || "Guest"}</p>
          <p className="text-sm text-gray-600">{order?.user?.email}</p>
          {order?.address?.phone && (
            <p className="text-sm text-gray-600 mt-1">{order.address.phone}</p>
          )}
        </Section>

        <Section title="Shipping address">
          {order.address ? (
            <div className="text-sm text-gray-700 leading-relaxed">
              <p className="font-medium">{order.address.fullName}</p>
              <p>{order.address.addressLine1}</p>
              {order.address.addressLine2 && <p>{order.address.addressLine2}</p>}
              <p>
                {order.address.city}, {order.address.state} {order.address.postalCode}
              </p>
              <p>{order.address.country}</p>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No address provided</p>
          )}
        </Section>
      </div>

      <Section title="Items">
        <div className="divide-y">
          {(order.products || []).map((item, i) => (
            <div key={i} className="flex items-center gap-3 py-3">
              <img
                src={item?.productId?.image}
                alt=""
                className="w-14 h-14 object-cover rounded border"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {item?.productId?.name || item?.name}
                </p>
                <p className="text-xs text-gray-500">
                  {item.size ? `Size: ${item.size} · ` : ""}Qty: {item.quantity}
                </p>
              </div>
              <p className="text-sm font-semibold text-gray-800">
                ₹{Number(item.price) * Number(item.quantity)}
              </p>
            </div>
          ))}
        </div>
        <div className="border-t mt-3 pt-3 space-y-1 text-sm">
          {order.subtotalAmount != null && (
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{order.subtotalAmount}</span>
            </div>
          )}
          {order.shippingFee != null && (
            <div className="flex justify-between text-gray-600">
              <span>Shipping</span>
              <span>{order.shippingFee === 0 ? "Free" : `₹${order.shippingFee}`}</span>
            </div>
          )}
          <div className="flex justify-between pt-1">
            <span className="font-semibold">Total</span>
            <span className="font-semibold text-green-600">₹{order.totalAmount}</span>
          </div>
        </div>
      </Section>

      <Section
        title="Payment"
        action={
          isRefundable && (
            <button
              onClick={() => setRefundOpen(true)}
              className="px-3 py-1.5 text-xs rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
            >
              Refund
            </button>
          )
        }
      >
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-gray-500">Method</p>
            <p className="uppercase">{order.paymentMethod || "cod"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Status</p>
            <Badge value={order.paymentStatus} palette={paymentStatusStyles} />
          </div>
        </div>

        {payments.length > 0 && (
          <div className="mt-4">
            <p className="text-xs text-gray-500 uppercase mb-2">Attempts</p>
            <div className="divide-y border rounded">
              {payments.map((p) => (
                <div key={p._id} className="p-3 text-xs flex flex-col gap-1">
                  <div className="flex justify-between items-center">
                    <Badge value={p.status} palette={paymentStatusStyles} />
                    <span className="text-gray-500">
                      {new Date(p.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Amount</span>
                    <span className="font-semibold">{formatRupees(p.amount)}</span>
                  </div>
                  {p.providerPaymentId && (
                    <div className="flex justify-between text-gray-600">
                      <span>Payment ID</span>
                      <span className="font-mono">{p.providerPaymentId}</span>
                    </div>
                  )}
                  {p.providerOrderId && (
                    <div className="flex justify-between text-gray-600">
                      <span>Razorpay Order</span>
                      <span className="font-mono">{p.providerOrderId}</span>
                    </div>
                  )}
                  {p.refundId && (
                    <div className="flex justify-between text-gray-600">
                      <span>Refund</span>
                      <span className="font-mono">{p.refundId}</span>
                    </div>
                  )}
                  {p.errorDescription && (
                    <p className="text-red-600">{p.errorDescription}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Section>

      {refundOpen && paidPayment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={() => !refundLoading && setRefundOpen(false)}
        >
          <div
            className="bg-white rounded-lg shadow-lg w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold mb-2">Refund payment</h2>
            <p className="text-sm text-gray-600 mb-4">
              This will refund the customer via Razorpay. The action cannot be undone.
            </p>
            <div className="text-sm space-y-2 bg-gray-50 rounded p-3 mb-4">
              <div className="flex justify-between">
                <span className="text-gray-500">Amount</span>
                <span className="font-semibold">
                  {formatRupees(paidPayment.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment ID</span>
                <span className="font-mono text-xs truncate ml-2">
                  {paidPayment.providerPaymentId}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRefundOpen(false)}
                disabled={refundLoading}
                className="px-4 py-2 text-sm rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmRefund}
                disabled={refundLoading}
                className="px-4 py-2 text-sm rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
              >
                {refundLoading ? "Processing..." : "Confirm Refund"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default OrderDetail
