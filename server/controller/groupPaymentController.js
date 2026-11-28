import orderModel from "../models/OrderModel.js";
import razorpay from "../config/razorpay.js";
import { forwardManufacturingOrder } from "../utils/manufacturingEmail.js";

const fail = (message) => {
    const error = new Error(message)
    error.isValidation = true
    throw error
}

const respondError = (res, label, error) => {
    if (!error.isValidation) console.error(`${label} error:`, error)
    return res.json({ success: false, message: error.isValidation ? error.message : "Something went wrong. Please try again." })
}

const STAGES = ["advance", "balance"]
const paise = (rupees) => Math.round(Number(rupees) * 100)

const loadOwnGroupOrder = async (userId, orderId) => {
    let order = null
    try {
        order = await orderModel.findById(orderId)
    } catch {
        order = null
    }
    if (!order || String(order.userId) !== String(userId) || !order.isGroup) fail("Order not found")
    return order
}

// Customer: start paying the advance or the balance of a group order (Razorpay)
const payGroupOrder = async (req, res) => {
    try {
        const { userId, orderId, stage } = req.body
        if (!STAGES.includes(stage)) fail("Invalid payment")
        if (!razorpay) fail("Razorpay is not configured on the server yet")

        const order = await loadOwnGroupOrder(userId, orderId)
        if (stage === "advance" && order.advancePaid) fail("The advance is already paid")
        if (stage === "balance") {
            if (!order.advancePaid) fail("Please pay the advance first")
            if (order.balancePaid) fail("The balance is already paid")
        }
        const amount = paise(stage === "advance" ? order.advanceAmount : order.balanceAmount)
        if (!(amount >= 100)) fail("Invalid payment amount")

        const created = await razorpay.orders.create({
            amount,
            currency: "INR",
            receipt: `${order._id}:${stage}`
        })
        return res.json({ success: true, order: created })
    } catch (error) {
        return respondError(res, "payGroupOrder", error)
    }
}

// Customer: confirm a payment. The paid status and amount come from Razorpay, not the browser.
const verifyGroupPayment = async (req, res) => {
    try {
        const { userId, razorpay_order_id } = req.body
        if (!razorpay) fail("Razorpay is not configured on the server yet")

        const info = await razorpay.orders.fetch(String(razorpay_order_id || ""))
        if (!info || info.status !== "paid") fail("Payment was not completed")

        const [orderId, stage] = String(info.receipt || "").split(":")
        if (!STAGES.includes(stage)) fail("Unknown payment")
        const order = await loadOwnGroupOrder(userId, orderId)

        const expected = paise(stage === "advance" ? order.advanceAmount : order.balanceAmount)
        if (Number(info.amount) !== expected) fail("Paid amount does not match the order")

        if (stage === "advance") {
            await orderModel.updateOne({ _id: order._id, advancePaid: { $ne: true } }, { $set: { advancePaid: true, advancePaidAt: Date.now() } })
        } else {
            if (!order.advancePaid) fail("Advance has not been paid")
            await orderModel.updateOne(
                { _id: order._id, advancePaid: true, balancePaid: { $ne: true } },
                { $set: { balancePaid: true, balancePaidAt: Date.now(), payment: true } }
            )
        }
        const manufacturingNotification = await forwardManufacturingOrder(order._id)
        return res.json({
            success: true,
            message: stage === "advance" ? "Advance received. Your order is confirmed." : "Balance received. Thank you!",
            manufacturingNotification
        })
    } catch (error) {
        return respondError(res, "verifyGroupPayment", error)
    }
}

export { payGroupOrder, verifyGroupPayment }
