import { useEffect, useState } from "react"
import { FaWhatsapp } from "react-icons/fa"
import api from "../api"
import { useToast } from "../utils/ToastProvider"

const initialState = {
  enabled: true,
  phoneNumber: "",
  buttonLabel: "Chat on WhatsApp",
  defaultMessage: "Hi! I have a question about your store.",
}

const WhatsAppSettings = () => {
  const [form, setForm] = useState(initialState)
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
        const res = await api.get("/whatsapp")
        if (active && res?.data?.config) {
          const cfg = res.data.config
          setForm({
            enabled: cfg.enabled ?? true,
            phoneNumber: cfg.phoneNumber || "",
            buttonLabel: cfg.buttonLabel || "Chat on WhatsApp",
            defaultMessage: cfg.defaultMessage || "Hi! I have a question about your store.",
          })
        }
      } catch (err) {
        if (active) {
          setError(err?.response?.data?.message || "Failed to load WhatsApp settings")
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

  const normalizedDigits = String(form.phoneNumber || "").replace(/\D/g, "")
  const previewUrl =
    normalizedDigits.length >= 7
      ? `https://wa.me/${normalizedDigits}?text=${encodeURIComponent(form.defaultMessage || "")}`
      : ""

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target
    if (name === "phoneNumber") {
      setForm((prev) => ({ ...prev, phoneNumber: value.replace(/[^\d+\s-]/g, "") }))
      return
    }
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")

    if (normalizedDigits && (normalizedDigits.length < 7 || normalizedDigits.length > 15)) {
      setError("Enter a valid phone number with country code (7 to 15 digits).")
      return
    }
    if (form.enabled && !normalizedDigits) {
      setError("Enter a WhatsApp phone number (with country code) before enabling.")
      return
    }

    setSaving(true)
    try {
      const res = await api.put("/whatsapp", {
        enabled: form.enabled,
        phoneNumber: normalizedDigits,
        buttonLabel: form.buttonLabel.trim() || "Chat on WhatsApp",
        defaultMessage: form.defaultMessage.trim(),
      })
      if (res?.data?.success) {
        if (res.data.config) {
          setForm({
            enabled: res.data.config.enabled,
            phoneNumber: res.data.config.phoneNumber || "",
            buttonLabel: res.data.config.buttonLabel || "Chat on WhatsApp",
            defaultMessage: res.data.config.defaultMessage || "",
          })
        }
        showToast("WhatsApp settings saved")
      } else {
        setError(res?.data?.message || "Failed to save WhatsApp settings")
      }
    } catch (err) {
      const msg = err?.response?.data?.message || "Failed to save WhatsApp settings"
      setError(msg)
      showToast(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex-1 px-6 md:px-10 py-6 max-w-3xl">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <FaWhatsapp className="text-green-600" />
          WhatsApp Click-to-Chat
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Configure the storefront WhatsApp number and pre-filled message for customer inquiries.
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

          <div className="rounded-lg border border-gray-200 p-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="enabled"
                checked={form.enabled}
                onChange={handleChange}
                className="h-4 w-4 accent-green-600"
              />
              <div>
                <p className="text-sm font-medium text-gray-800">
                  Enable WhatsApp Click-to-Chat on Storefront
                </p>
                <p className="text-xs text-gray-500">
                  Shows the floating button, Footer/Help Center links, and product inquiry button.
                </p>
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">
                WhatsApp Number (with country code)
              </span>
              <input
                type="text"
                name="phoneNumber"
                value={form.phoneNumber}
                onChange={handleChange}
                placeholder="919876543210"
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none"
              />
              <span className="mt-1 block text-xs text-gray-500">
                Example: 919876543210 (91 + 10-digit number, no + needed)
              </span>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-gray-700">Button Label</span>
              <input
                type="text"
                name="buttonLabel"
                value={form.buttonLabel}
                onChange={handleChange}
                maxLength={40}
                placeholder="Chat on WhatsApp"
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Default Greeting Message</span>
            <textarea
              name="defaultMessage"
              value={form.defaultMessage}
              onChange={handleChange}
              rows={3}
              maxLength={300}
              placeholder="Hi! I have a question about your store."
              className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none"
            />
          </label>

          <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 text-xs text-gray-600 space-y-2">
            <p className="font-semibold text-gray-800">Click-to-Chat Preview</p>
            {previewUrl ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono break-all text-gray-700">{previewUrl}</span>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700"
                >
                  <FaWhatsapp />
                  Test Link
                </a>
              </div>
            ) : (
              <p className="text-gray-500">
                Enter a valid phone number (7-15 digits with country code) to preview the link.
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-red-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default WhatsAppSettings
