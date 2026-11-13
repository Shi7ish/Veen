import settingsModel from "../models/SettingsModel.js";

// Used until the admin saves their own values
export const DEFAULT_SETTINGS = { deliveryFee: 10, codFee: 49, deliveryEstimate: "8–10 days" }

const MAX_FEE = 10000

// Current settings, with defaults for anything the admin has not set
export const getSettings = async () => {
    const doc = await settingsModel.findOne({ key: "main" })
    const pick = (key) => (doc && doc[key] !== undefined && doc[key] !== null ? doc[key] : DEFAULT_SETTINGS[key])
    return { deliveryFee: pick("deliveryFee"), codFee: pick("codFee"), deliveryEstimate: pick("deliveryEstimate") }
}

// Validates what the admin typed. Returns { values } or { error }.
export const cleanSettings = (body) => {
    const fee = (raw, label) => {
        if (raw === "" || raw === null || raw === undefined) return { error: `${label} is required` }
        const n = Number(raw)
        if (!Number.isFinite(n) || n < 0 || n > MAX_FEE) return { error: `${label} must be between 0 and ${MAX_FEE}` }
        if (Math.round(n * 100) !== n * 100 && Math.abs(Math.round(n * 100) - n * 100) > 1e-6) return { error: `${label} can have at most 2 decimals` }
        return { value: Math.round(n * 100) / 100 }
    }
    const delivery = fee(body?.deliveryFee, "Delivery fee")
    if (delivery.error) return { error: delivery.error }
    const cod = fee(body?.codFee, "COD fee")
    if (cod.error) return { error: cod.error }
    const estimate = String(body?.deliveryEstimate ?? "").trim()
    if (!estimate) return { error: "Delivery estimate is required" }
    if (estimate.length > 30) return { error: "Delivery estimate must be 30 characters or fewer" }
    return { values: { deliveryFee: delivery.value, codFee: cod.value, deliveryEstimate: estimate } }
}

// Customized items cannot be returned, so the customer must tick the box
export const requireNoReturn = (hasCustom, body) => {
    if (hasCustom && body?.acceptedNoReturn !== true) {
        const error = new Error("Please confirm that customized items cannot be returned")
        error.isValidation = true
        throw error
    }
}
