import { useEffect, useState } from "react"
import api from "../api"
import { useToast } from "../utils/ToastProvider"

const initialConfig = {
  shippingFee: 49,
  freeShippingEnabled: true,
  freeShippingThreshold: 499,
  estimatedDeliveryDays: "3-5 business days",
  codEnabled: true,
  deliveryNotes: "",
}

const DeliverySettings = () => {
  const [form, setForm] = useState(initialConfig)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const { showToast } = useToast()

  useEffect(() => {
    let active = true
    const loadConfig = async () => {
      setLoading(true)
      setError("")
      try {
        const res = await api.get("/delivery")
        if (active && res?.data?.config) {
          const cfg = res.data.config
          setForm({
            shippingFee: cfg.shippingFee ?? 49,
            freeShippingEnabled: cfg.freeShippingEnabled ?? true,
            freeShippingThreshold: cfg.freeShippingThreshold ?? 499,
            estimatedDeliveryDays: cfg.estimatedDeliveryDays || "3-5 business days",
            codEnabled: cfg.codEnabled ?? true,
            deliveryNotes: cfg.deliveryNotes || "",
          })
        }
      } catch (err) {
        if (active) {
          setError(err?.response?.data?.message || "Failed to load delivery settings")
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadConfig()
    return () => {
      active = false
    }
  }, [])

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")

    const fee = Number(form.shippingFee)
    const threshold = Number(form.freeShippingThreshold)
    if (!Number.isFinite(fee) || fee < 0) {
      setError("Shipping fee must be 0 or greater")
      return
    }
    if (form.freeShippingEnabled && (!Number.isFinite(threshold) || threshold < 0)) {
      setError("Free shipping threshold must be 0 or greater")
      return
    }
    if (!form.estimatedDeliveryDays.trim()) {
      setError("Estimated delivery window is required")
      return
    }

    setSaving(true)
    try {
      const res = await api.put("/delivery", {
        shippingFee: fee,
        freeShippingEnabled: form.freeShippingEnabled,
        freeShippingThreshold: threshold,
        estimatedDeliveryDays: form.estimatedDeliveryDays.trim(),
        codEnabled: form.codEnabled,
        deliveryNotes: form.deliveryNotes.trim(),
      })
      if (res?.data?.success) {
        showToast("Delivery configuration saved")
      } else {
        setError(res?.data?.message || "Failed to save delivery configuration")
      }
    } catch (err) {
      const msg = err?.response?.data?.message || "Failed to save delivery configuration"
      setError(msg)
      showToast(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex-1 px-6 md:px-10 py-6 max-w-3xl">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">Delivery Configuration</h1>
        <p className="text-sm text-gray-500 mt-1">
          Configure storewide shipping rates, free delivery thresholds, and Cash on Delivery availability.
        </p>
      </div>

      {loading ? (
        <p className="text-gray-600">Loading settings...</p>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-6 space-y-5">
          {error && (
            <p className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Standard Shipping Fee (₹)</span>
              <input
                type="number"
                min="0"
                step="1"
                name="shippingFee"
                value={form.shippingFee}
                onChange={handleChange}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-red-400 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-gray-700">Estimated Delivery Window</span>
              <input
                type="text"
                name="estimatedDeliveryDays"
                value={form.estimatedDeliveryDays}
                onChange={handleChange}
                placeholder="3-5 business days"
                maxLength={80}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-red-400 focus:outline-none"
              />
            </label>
          </div>

          <div className="rounded-lg border border-gray-200 p-4 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="freeShippingEnabled"
                checked={form.freeShippingEnabled}
                onChange={handleChange}
                className="h-4 w-4 accent-red-500"
              />
              <div>
                <p className="text-sm font-medium text-gray-800">Enable Free Shipping Threshold</p>
                <p className="text-xs text-gray-500">
                  Waive the shipping fee when the cart subtotal meets or exceeds the threshold below.
                </p>
              </div>
            </label>

            {form.freeShippingEnabled && (
              <label className="block pl-7">
                <span className="text-sm font-medium text-gray-700">
                  Free Shipping Above (₹)
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="freeShippingThreshold"
                  value={form.freeShippingThreshold}
                  onChange={handleChange}
                  className="mt-1 w-full max-w-xs rounded border border-gray-300 px-3 py-2 text-sm focus:border-red-400 focus:outline-none"
                />
              </label>
            )}
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="codEnabled"
                checked={form.codEnabled}
                onChange={handleChange}
                className="h-4 w-4 accent-red-500"
              />
              <div>
                <p className="text-sm font-medium text-gray-800">Allow Cash on Delivery (COD)</p>
                <p className="text-xs text-gray-500">
                  Disable this to accept only online Razorpay payments at checkout.
                </p>
              </div>
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">
              Checkout Delivery Note (Optional)
            </span>
            <textarea
              name="deliveryNotes"
              value={form.deliveryNotes}
              onChange={handleChange}
              rows={2}
              maxLength={240}
              placeholder="e.g. Orders placed before 2 PM dispatch the same day."
              className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-red-400 focus:outline-none"
            />
          </label>

          <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 text-xs text-gray-600">
            <p className="font-semibold text-gray-800 mb-1">Checkout Preview</p>
            <p>
              {Number(form.shippingFee || 0) === 0
                ? "Shipping is free on all orders."
                : form.freeShippingEnabled
                ? `Orders below ₹${Number(form.freeShippingThreshold || 0)} pay ₹${Number(
                    form.shippingFee || 0
                  )} shipping; orders ₹${Number(form.freeShippingThreshold || 0)}+ ship free.`
                : `Flat ₹${Number(form.shippingFee || 0)} shipping on all orders.`}
              {` Estimated delivery: ${form.estimatedDeliveryDays || "3-5 business days"}.`}
              {form.codEnabled ? " COD enabled." : " COD disabled (online payment only)."}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-red-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default DeliverySettings
