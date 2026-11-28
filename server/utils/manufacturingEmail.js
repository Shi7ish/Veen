import nodemailer from "nodemailer";
import orderModel from "../models/OrderModel.js";

const clean = (value) => String(value ?? "").replace(/\r?\n/g, " ").trim();

const orderEmailText = (order) => {
    const address = order.address || {};
    const paymentStatus = order.payment
        ? "Paid"
        : order.paymentMethod === "COD"
            ? "Cash on delivery"
            : order.isGroup && order.advancePaid
                ? "Advance paid"
                : "Pending";
    const lines = [
        `Order ID: ${order._id}`,
        `Placed: ${new Date(order.date).toISOString()}`,
        `Payment method: ${clean(order.paymentMethod)}`,
        `Payment status: ${paymentStatus}`,
        `Total: INR ${Number(order.amount).toFixed(2)}`,
        "",
        "Customer and delivery details:"
    ];

    for (const [label, value] of Object.entries(address)) {
        if (value) lines.push(`${clean(label)}: ${clean(value)}`);
    }

    lines.push("", "Items:");
    for (const [index, item] of (order.items || []).entries()) {
        lines.push(
            `${index + 1}. ${clean(item.name)} - quantity ${clean(item.quantity)}, size ${clean(item.size)}${item.colour ? `, colour ${clean(item.colour)}` : ""}`
        );
        if (item.isGroup && Array.isArray(item.sizeSheet)) {
            lines.push("   Group size sheet:");
            for (const entry of item.sizeSheet) {
                lines.push(`   - ${clean(entry.name)}: ${clean(entry.size)}`);
            }
        }
        if (item.isCustom && item.customization) {
            const customization = item.customization;
            lines.push(`   Design type: ${clean(customization.designType)}`);
            if (customization.text) lines.push(`   Text: ${clean(customization.text)}`);
            if (customization.idea) lines.push(`   Design notes: ${clean(customization.idea)}`);
            if (customization.readyDesign) lines.push(`   VEEN design: ${clean(customization.readyDesign)}`);
            for (const image of customization.images || []) {
                const url = typeof image === "string" ? image : image.url;
                if (url) lines.push(`   Reference image: ${clean(url)}`);
            }
            for (const preview of item.design?.previews || []) {
                for (const image of preview.images || []) {
                    if (image.url) lines.push(`   Approved preview: ${clean(image.url)}`);
                }
            }
        }
        for (const image of Array.isArray(item.image) ? item.image : [item.image]) {
            if (image) lines.push(`   Product image: ${clean(image)}`);
        }
    }

    return lines.join("\n");
};

const canManufacture = (order) => {
    if (order.hasCustom && order.designStatus !== "approved") return false;
    if (order.isGroup) return order.advancePaid;
    return order.paymentMethod === "COD" || order.payment;
};

const sendManufacturingEmail = async (order) => {
    const { SMTP_HOST, SMTP_USER, SMTP_PASS, MANUFACTURING_EMAIL } = process.env;
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !MANUFACTURING_EMAIL) {
        throw new Error("Manufacturing email is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and MANUFACTURING_EMAIL.");
    }

    const port = Number(process.env.SMTP_PORT || 587);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("SMTP_PORT must be a valid port number.");
    }

    const transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port,
        secure: process.env.SMTP_SECURE === "true",
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 30000,
        auth: { user: SMTP_USER, pass: SMTP_PASS }
    });

    await transporter.sendMail({
        from: process.env.SMTP_FROM || SMTP_USER,
        to: MANUFACTURING_EMAIL,
        subject: `Manufacturing order ${order._id}`,
        text: orderEmailText(order)
    });
};

export const forwardManufacturingOrder = async (orderId) => {
    const order = await orderModel.findById(orderId);
    if (!order || !canManufacture(order)) return "pending";
    if (order.manufacturingStatus === "sent" || order.manufacturingStatus === "sending") {
        return order.manufacturingStatus;
    }

    const claimed = await orderModel.findOneAndUpdate(
        {
            _id: orderId,
            $or: [
                { manufacturingStatus: { $in: ["pending", "failed"] } },
                { manufacturingStatus: { $exists: false } }
            ]
        },
        { $set: { manufacturingStatus: "sending" } },
        { new: true }
    );
    if (!claimed) {
        const latest = await orderModel.findById(orderId);
        return latest?.manufacturingStatus || "pending";
    }

    try {
        await sendManufacturingEmail(claimed);
        await orderModel.updateOne(
            { _id: orderId, manufacturingStatus: "sending" },
            { $set: { manufacturingStatus: "sent", manufacturingSentAt: Date.now() } }
        );
        return "sent";
    } catch (error) {
        await orderModel.updateOne(
            { _id: orderId, manufacturingStatus: "sending" },
            { $set: { manufacturingStatus: "failed" } }
        );
        console.error(`Manufacturing email failed for order ${orderId}:`, error);
        return "failed";
    }
};
