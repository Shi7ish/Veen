import mongoose from "mongoose";

// One document (key: "main") holding the store-wide checkout settings
const settingsSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    deliveryFee: { type: Number },
    codFee: { type: Number },
    deliveryEstimate: { type: String }
})

const settingsModel = mongoose.models.settings || mongoose.model("settings", settingsSchema)

export default settingsModel
