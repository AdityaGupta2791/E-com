import { useEffect, useMemo, useState } from "react"
import PropTypes from "prop-types"
import { useNavigate } from "react-router-dom"
import api from "../api"

const orderStatusOrder = ["pending", "processing", "shipped", "delivered", "cancelled"]

const paymentStatusStyles = {
  paid: "bg-green-100 text-green-700",
  pending: "bg-yellow-100 text-yellow-700",
  failed: "bg-red-100 text-red-700",
  refunded: "bg-gray-200 text-gray-700",
}

const orderStatusBars = {
  pending: "bg-yellow-400",
  processing: "bg-blue-400",
  shipped: "bg-indigo-400",
  delivered: "bg-green-500",
  cancelled: "bg-red-400",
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

const KpiCard = ({ label, value, sub, accent }) => (
  <div className="bg-white rounded-lg shadow-sm p-5 border-l-4" style={{ borderColor: accent }}>
    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
    <p className="text-2xl font-bold mt-1 text-gray-900">{value}</p>
    {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
  </div>
)

KpiCard.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.node.isRequired,
  sub: PropTypes.node,
  accent: PropTypes.string.isRequired,
}

const Dashboard = () => {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const [ordersRes, productsRes] = await Promise.all([
          api.get("/orders"),
          api.get("/products/"),
        ])
        if (!mounted) return
        setOrders(ordersRes?.data?.orders || [])
        setProducts(productsRes?.data?.products || [])
      } catch (err) {
        if (!mounted) return
        setError(err?.response?.data?.message || "Failed to load dashboard")
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  const stats = useMemo(() => {
    const netRevenue = orders
      .filter((o) => o.paymentStatus === "paid")
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0)

    const pendingRevenue = orders
      .filter(
        (o) => o.paymentStatus === "pending" && o.orderStatus !== "cancelled"
      )
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0)

    const counts = orderStatusOrder.reduce((acc, key) => {
      acc[key] = orders.filter((o) => o.orderStatus === key).length
      return acc
    }, {})

    const lowStock = products.filter((p) => Number(p.stock || 0) <= 5)
    const failedPayments = orders.filter((o) => o.paymentStatus === "failed")

    const recent = [...orders]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5)

    return {
      netRevenue,
      pendingRevenue,
      totalOrders: orders.length,
      counts,
      lowStock,
      failedPayments,
      recent,
    }
  }, [orders, products])

  const ordersBreakdown = orderStatusOrder
    .filter((k) => stats.counts?.[k])
    .map((k) => `${stats.counts[k]} ${k}`)
    .join(" · ")

  const totalForBar =
    Object.values(stats.counts || {}).reduce((s, n) => s + n, 0) || 1

  if (loading) {
    return (
      <div className="px-6 md:px-10 py-6">
        <p className="text-gray-500">Loading dashboard...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="px-6 md:px-10 py-6">
        <p className="text-red-600">{error}</p>
      </div>
    )
  }

  return (
    <div className="px-6 md:px-10 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Welcome back — here&apos;s what&apos;s happening across your store.
        </p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Net Revenue"
          value={`₹${stats.netRevenue.toLocaleString("en-IN")}`}
          sub="From paid orders"
          accent="#16a34a"
        />
        <KpiCard
          label="Pending Revenue"
          value={`₹${stats.pendingRevenue.toLocaleString("en-IN")}`}
          sub="Awaiting payment / delivery"
          accent="#eab308"
        />
        <KpiCard
          label="Orders"
          value={stats.totalOrders}
          sub={ordersBreakdown || "—"}
          accent="#3b82f6"
        />
        <KpiCard
          label="Low Stock"
          value={stats.lowStock.length}
          sub={
            stats.lowStock.length
              ? "Items with stock ≤ 5"
              : "All products well-stocked"
          }
          accent="#ef4444"
        />
      </div>

      {/* Order status strip */}
      <div className="bg-white rounded-lg shadow-sm p-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Order pipeline
        </p>
        {stats.totalOrders === 0 ? (
          <p className="text-sm text-gray-500">No orders yet.</p>
        ) : (
          <>
            <div className="flex w-full h-2 rounded overflow-hidden bg-gray-100">
              {orderStatusOrder.map((k) => {
                const count = stats.counts[k] || 0
                if (!count) return null
                const pct = (count / totalForBar) * 100
                return (
                  <div
                    key={k}
                    className={`${orderStatusBars[k]} h-full`}
                    style={{ width: `${pct}%` }}
                    title={`${k}: ${count}`}
                  />
                )
              })}
            </div>
            <div className="flex flex-wrap gap-3 mt-3 text-xs">
              {orderStatusOrder.map((k) => (
                <div key={k} className="flex items-center gap-1.5">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-full ${orderStatusBars[k]}`}
                  />
                  <span className="capitalize text-gray-600">{k}</span>
                  <span className="font-semibold text-gray-900">
                    {stats.counts[k] || 0}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Bottom: recent + needs attention */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent orders */}
        <div className="bg-white rounded-lg shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              Recent Orders
            </h2>
            <button
              onClick={() => navigate("/dashboard/orders")}
              className="text-xs text-blue-600 hover:underline"
            >
              View all →
            </button>
          </div>
          {stats.recent.length === 0 ? (
            <p className="text-sm text-gray-500">No orders yet.</p>
          ) : (
            <div className="divide-y">
              {stats.recent.map((o) => (
                <button
                  key={o._id}
                  type="button"
                  onClick={() => navigate(`/dashboard/orders/${o._id}`)}
                  className="w-full grid grid-cols-[1fr_auto_auto] items-center gap-3 py-3 text-left hover:bg-gray-50 transition px-2 rounded"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {o?.user?.name || "Guest"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(o.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge value={o.paymentStatus} palette={paymentStatusStyles} />
                  <p className="text-sm font-semibold text-green-600 w-20 text-right">
                    ₹{o.totalAmount}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Needs attention */}
        <div className="bg-white rounded-lg shadow-sm p-5">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
            Needs Attention
          </h2>

          {stats.failedPayments.length === 0 &&
          stats.lowStock.length === 0 ? (
            <p className="text-sm text-gray-500">
              All clear — no urgent items.
            </p>
          ) : (
            <div className="space-y-4">
              {stats.failedPayments.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-red-700 mb-1">
                    Failed payments ({stats.failedPayments.length})
                  </p>
                  <div className="space-y-1">
                    {stats.failedPayments.slice(0, 3).map((o) => (
                      <button
                        key={o._id}
                        onClick={() => navigate(`/dashboard/orders/${o._id}`)}
                        className="w-full flex justify-between text-xs px-2 py-1 rounded hover:bg-red-50 text-left"
                      >
                        <span className="truncate text-gray-700">
                          {o?.user?.name || "Guest"} · ₹{o.totalAmount}
                        </span>
                        <span className="text-gray-500">
                          {new Date(o.createdAt).toLocaleDateString()}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {stats.lowStock.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-orange-700 mb-1">
                    Low stock ({stats.lowStock.length})
                  </p>
                  <div className="space-y-1">
                    {stats.lowStock.slice(0, 5).map((p) => (
                      <button
                        key={p._id}
                        onClick={() => navigate(`/dashboard/editproduct/${p._id}`)}
                        className="w-full flex justify-between text-xs px-2 py-1 rounded hover:bg-orange-50 text-left"
                      >
                        <span className="truncate text-gray-700">{p.name}</span>
                        <span className="font-semibold text-orange-700">
                          {p.stock} left
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
