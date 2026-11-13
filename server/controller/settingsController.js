import settingsModel from "../models/SettingsModel.js";
import { getSettings, cleanSettings } from "../utils/settings.js";

// Public: the storefront reads these to show fees and the delivery estimate
const publicSettings = async (req, res) => {
    try {
        return res.json({ success: true, settings: await getSettings() })
    } catch (error) {
        console.error("publicSettings error:", error)
        return res.json({ success: false, message: "Could not load settings" })
    }
}

// Admin: change the delivery fee, COD fee and delivery estimate
const updateSettings = async (req, res) => {
    try {
        const { values, error } = cleanSettings(req.body)
        if (error) return res.json({ success: false, message: error })
        await settingsModel.updateOne({ key: "main" }, { $set: values }, { upsert: true })
        return res.json({ success: true, message: "Settings saved", settings: await getSettings() })
    } catch (error) {
        console.error("updateSettings error:", error)
        return res.json({ success: false, message: "Could not save settings" })
    }
}

export { publicSettings, updateSettings }
