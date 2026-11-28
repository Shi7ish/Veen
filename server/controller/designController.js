import orderModel from "../models/OrderModel.js";
import { looksLikeImage, uploadBuffer } from "./customUploadController.js";
import { summarizeDesignStatus } from "../utils/designStatus.js";
import { forwardManufacturingOrder } from "../utils/manufacturingEmail.js";

const PREVIEW_FOLDER = "veen/design-previews"

const fail = (message) => {
    const error = new Error(message)
    error.isValidation = true
    throw error
}

const respondError = (res, label, error) => {
    if (!error.isValidation) console.error(`${label} error:`, error)
    return res.json({ success: false, message: error.isValidation ? error.message : "Something went wrong. Please try again." })
}

const loadOrder = async (orderId) => {
    let order = null
    try {
        order = await orderModel.findById(orderId)
    } catch {
        order = null
    }
    if (!order) fail("Order not found")
    return order
}

// Returns a copy of the order items with one customized line changed, plus the new overall status
const changeLine = (order, lineId, change) => {
    const items = order.toObject ? order.toObject().items : order.items
    const index = items.findIndex((item) => item.isCustom && item.lineId === lineId)
    if (index === -1) fail("Customized item not found in this order")
    const design = { status: "pending_preview", previews: [], comments: [], ...(items[index].design || {}) }
    items[index] = { ...items[index], design: change(design) }
    return { items, designStatus: summarizeDesignStatus(items) }
}

// Admin: upload a design preview (1 to 3 images) for one customized line
const sendPreview = async (req, res) => {
    try {
        const { orderId, lineId } = req.body
        const note = String(req.body.note ?? "").trim()
        if (note.length > 500) fail("Note must be 500 characters or fewer")

        const files = req.files || []
        if (files.length === 0) fail("Please choose at least one preview image")
        for (const file of files) {
            if (!looksLikeImage(file.buffer)) fail(`${file.originalname} is not a valid jpg, png or webp image`)
        }

        const order = await loadOrder(orderId)
        const current = (order.items || []).find((item) => item.isCustom && item.lineId === lineId)
        if (current?.design?.status === "approved") fail("This design is already approved")
        if (order.isGroup && !order.advancePaid) fail("The customer has not paid the 50% advance yet")

        const results = await Promise.all(files.map((file) => uploadBuffer(file.buffer, PREVIEW_FOLDER)))
        const version = {
            images: results.map((r) => ({ url: r.secure_url, publicId: r.public_id })),
            note,
            sentAt: Date.now()
        }

        const { items, designStatus } = changeLine(order, lineId, (design) => ({
            ...design,
            status: "preview_sent",
            previews: [...(design.previews || []), version]
        }))
        await orderModel.findByIdAndUpdate(orderId, { items, designStatus })

        return res.json({ success: true, message: "Preview sent to the customer" })
    } catch (error) {
        return respondError(res, "sendPreview", error)
    }
}

// Customer: approve a design preview, or ask for changes
const respondToDesign = async (req, res) => {
    try {
        const { userId, orderId, lineId, action } = req.body
        if (action !== "approve" && action !== "changes") fail("Invalid action")

        const order = await loadOrder(orderId)
        if (String(order.userId) !== String(userId)) fail("Order not found")

        const current = (order.items || []).find((item) => item.isCustom && item.lineId === lineId)
        if (!current) fail("Customized item not found in this order")
        if (current.design?.status !== "preview_sent") fail("There is no preview waiting for your response")

        let comment = ""
        if (action === "changes") {
            comment = String(req.body.comment ?? "").trim()
            if (!comment) fail("Please tell us what to change")
            if (comment.length > 500) fail("Comment must be 500 characters or fewer")
        }

        const { items, designStatus } = changeLine(order, lineId, (design) =>
            action === "approve"
                ? { ...design, status: "approved", approvedAt: Date.now() }
                : {
                    ...design,
                    status: "changes_requested",
                    comments: [...(design.comments || []), { by: "customer", text: comment, at: Date.now() }]
                }
        )
        await orderModel.findByIdAndUpdate(orderId, { items, designStatus })
        const manufacturingNotification = action === "approve"
            ? await forwardManufacturingOrder(orderId)
            : "pending"

        return res.json({
            success: true,
            message: action === "approve" ? "Design approved. We will start printing." : "Your changes have been sent to us.",
            manufacturingNotification
        })
    } catch (error) {
        return respondError(res, "respondToDesign", error)
    }
}

export { sendPreview, respondToDesign }
