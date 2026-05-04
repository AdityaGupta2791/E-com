import { useEffect, useState } from "react"
import PropTypes from "prop-types"
import { useNavigate } from "react-router-dom"
import api from "../api"
import { useToast } from "../utils/ToastProvider"

const paymentStatusStyles = {
  paid: "bg-green-100 text-green-700",
  pending: "bg-yellow-100 text-yellow-700",
  failed: "bg-red-100 text-red-700",
  refunded: "bg-gray-200 text-gray-700",
}

const Badge = ({ value, palette }) => {
  const cls = palette[value] || "bg-gray-100 text-gray-700"
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs capitalize ${cls}`}>
      {value || "—"}
    </span>
  )
}

Badge.propTypes = {
  value: PropTypes.string,
  palette: PropTypes.object.isRequired,
}

const Orders = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const { showToast } = useToast()
  const navigate = useNavigate()

  const fetchOrders = async () => {
    setLoading(true)
    setError("")
    try {
      const res = await api.get("/orders")
      if (res?.data?.success) {
        setOrders(res.data.orders || [])
      } else {
        setError("Failed to load orders")
      }
    } catch (err) {
      setError("Server error")
      showToast(err?.response?.data?.message || "Failed to load orders")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const shortId = (id) => (id ? `${id.slice(0, 6)}…${id.slice(-4)}` : "—")

  return (
    <div className="flex-1 px-6 md:px-10 py-6">
      <h1 className="text-2xl font-semibold mb-4">Orders</h1>

      {loading && <p>Loading...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="bg-white rounded-lg shadow-sm">
          <div className="grid grid-cols-[140px_1.4fr_100px_100px_120px_120px_40px] items-center px-4 py-3 text-sm font-medium text-gray-600 border-b">
            <p>Order ID</p>
            <p>User</p>
            <p>Amount</p>
            <p>Method</p>
            <p>Payment</p>
            <p>Date</p>
            <p />
          </div>

          <div className="divide-y">
            {orders.map((order) => (
              <button
                key={order._id}
                type="button"
                onClick={() => navigate(`/dashboard/orders/${order._id}`)}
                className="w-full grid grid-cols-[140px_1.4fr_100px_100px_120px_120px_40px] items-center px-4 py-3 text-sm text-left hover:bg-gray-50 transition"
              >
                <p className="font-mono text-xs text-gray-700" title={order._id}>
                  {shortId(order._id)}
                </p>

                <div className="min-w-0">
                  <p className="font-medium truncate">
                    {order?.user?.name || "Guest"}
                  </p>
                  <p className="text-gray-500 text-xs truncate">
                    {order?.user?.email}
                  </p>
                </div>

                <p className="font-semibold text-green-600">₹{order.totalAmount}</p>

                <p className="uppercase text-xs text-gray-700">
                  {order.paymentMethod || "cod"}
                </p>

                <div>
                  <Badge value={order.paymentStatus} palette={paymentStatusStyles} />
                </div>

                <p className="text-gray-600">
                  {new Date(order.createdAt).toLocaleDateString()}
                </p>

                <p className="text-gray-400 text-lg">›</p>
              </button>
            ))}

            {orders.length === 0 && (
              <p className="p-4 text-gray-500">No orders found</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default Orders
