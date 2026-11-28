import orderModel from "../models/OrderModel.js";
import userModel from "../models/UserModel.js";
import stripe from "../config/stripe.js";
import razorpay from "../config/razorpay.js";
import { buildOrder, clearOrderedCustomItems } from "../utils/buildOrder.js";
import { statusBlock } from "../utils/orderGates.js";
import { getSettings, requireNoReturn } from "../utils/settings.js";
import { forwardManufacturingOrder } from "../utils/manufacturingEmail.js";

// Global variables
const currency = 'inr';

// Placing order using COD Method
const placeOrder = async (req, res) => {
    try {
        const { userId, address } = req.body;
        const settings = await getSettings();
        const { items, amount, hasCustom } = await buildOrder(userId, req.body.items, settings.deliveryFee + settings.codFee);
        requireNoReturn(hasCustom, req.body);
        const orderData = {
            userId,
            items,
            amount,
            address,
            hasCustom,
            designStatus: hasCustom ? 'pending_preview' : '',
            deliveryFee: settings.deliveryFee,
            codFee: settings.codFee,
            noReturnAccepted: hasCustom,
            paymentMethod: 'COD',
            payment: false,
            date: Date.now()
        };

        const newOrder = new orderModel(orderData);
        await newOrder.save();

        await userModel.findByIdAndUpdate(userId, { cartData: {} });
        await clearOrderedCustomItems(userId, items);
        const manufacturingNotification = await forwardManufacturingOrder(newOrder._id);

        return res.json({ success: true, message: 'Order Placed Successfully', manufacturingNotification });
    } catch (error) {
        console.error("placeOrder error:", error);
        return res.json({ success: false, message: error.message });
    }
};

// Placing order using Stripe Method
const placeStripeOrder = async (req, res) => {
    try {
        const { userId, address } = req.body;
        const { origin } = req.headers;

        if (!stripe) {
            return res.json({
                success: false,
                message: 'Stripe gateway is not configured with live credentials. Please select Cash on Delivery or use store checkout.'
            });
        }

        const settings = await getSettings();
        const { items, amount, hasCustom } = await buildOrder(userId, req.body.items, settings.deliveryFee);
        requireNoReturn(hasCustom, req.body);
        const orderData = {
            userId,
            items,
            amount,
            address,
            hasCustom,
            designStatus: hasCustom ? 'pending_preview' : '',
            deliveryFee: settings.deliveryFee,
            noReturnAccepted: hasCustom,
            paymentMethod: 'Stripe',
            payment: false,
            date: Date.now()
        };

        const newOrder = new orderModel(orderData);
        await newOrder.save();

        const line_items = items.map((item) => ({
            price_data: {
                currency: currency,
                product_data: {
                    name: item.name
                },
                unit_amount: Math.round(item.price * 100)
            },
            quantity: item.quantity
        }));

        if (settings.deliveryFee > 0) {
            line_items.push({
                price_data: {
                    currency: currency,
                    product_data: {
                        name: 'Delivery Charges'
                    },
                    unit_amount: Math.round(settings.deliveryFee * 100)
                },
                quantity: 1
            });
        }

        const session = await stripe.checkout.sessions.create({
            success_url: `${origin}/verify?success=true&orderId=${newOrder._id}`,
            cancel_url: `${origin}/verify?success=false&orderId=${newOrder._id}`,
            line_items,
            mode: 'payment'
        });
        await orderModel.findByIdAndUpdate(newOrder._id, { stripeSessionId: session.id });

        return res.json({ success: true, session_url: session.url });
    } catch (error) {
        console.error("placeStripeOrder error:", error);
        return res.json({ success: false, message: error.message });
    }
};

// Verify Stripe
const verifyStripe = async (req, res) => {
    const { orderId, userId, success } = req.body;

    try {
        // Only the owner's own unpaid Stripe order can be touched here
        let order = null;
        try {
            order = await orderModel.findById(orderId);
        } catch {
            order = null;
        }
        if (!order || String(order.userId) !== String(userId) || order.paymentMethod !== 'Stripe') {
            return res.json({ success: false, message: 'Order not found' });
        }
        if (order.payment) {
            return res.json({ success: true });
        }

        if (success === 'true' || success === true) {
            // The browser's word is not enough: ask Stripe whether the session was paid
            if (!stripe || !order.stripeSessionId) {
                return res.json({ success: false, message: 'Payment could not be verified' });
            }
            const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
            if (!session || session.payment_status !== 'paid') {
                return res.json({ success: false, message: 'Payment has not been completed' });
            }
            await orderModel.findByIdAndUpdate(orderId, { payment: true });
            const manufacturingNotification = await forwardManufacturingOrder(orderId);
            await userModel.findByIdAndUpdate(userId, { cartData: {} });
            await clearOrderedCustomItems(userId, order.items);
            return res.json({ success: true, manufacturingNotification });
        } else {
            await orderModel.deleteOne({ _id: orderId, userId, paymentMethod: 'Stripe', payment: false });
            return res.json({ success: false });
        }
    } catch (error) {
        console.error("verifyStripe error:", error);
        return res.json({ success: false, message: error.message });
    }
};

// Placing order using Razorpay Method
const placeRazorpayOrder = async (req, res) => {
    try {
        const { userId, address } = req.body;

        if (!razorpay) {
            return res.json({
                success: false,
                message: 'Razorpay gateway is not configured with live credentials. Please select Cash on Delivery or use store checkout.'
            });
        }

        const settings = await getSettings();
        const { items, amount, hasCustom } = await buildOrder(userId, req.body.items, settings.deliveryFee);
        requireNoReturn(hasCustom, req.body);
        const orderData = {
            userId,
            items,
            amount,
            address,
            hasCustom,
            designStatus: hasCustom ? 'pending_preview' : '',
            deliveryFee: settings.deliveryFee,
            noReturnAccepted: hasCustom,
            paymentMethod: 'Razorpay',
            payment: false,
            date: Date.now()
        };

        const newOrder = new orderModel(orderData);
        await newOrder.save();

        const options = {
            amount: Math.round(amount * 100),
            currency: currency.toUpperCase(),
            receipt: newOrder._id.toString()
        };

        razorpay.orders.create(options, (error, order) => {
            if (error) {
                console.error("Razorpay order create error:", error);
                return res.json({ success: false, message: error.description || error.message || 'Razorpay order creation failed' });
            }
            return res.json({ success: true, order });
        });
    } catch (error) {
        console.error("placeRazorpayOrder error:", error);
        return res.json({ success: false, message: error.message });
    }
};

// Verify Razorpay
const verifyRazorpay = async (req, res) => {
    try {
        const { userId, razorpay_order_id } = req.body;

        if (!razorpay) {
            return res.json({ success: false, message: 'Razorpay is not configured' });
        }

        const orderInfo = await razorpay.orders.fetch(razorpay_order_id);

        if (orderInfo && orderInfo.status === "paid") {
            // The paid Razorpay order must belong to this customer and match the order amount
            const own = await orderModel.findOne({ _id: orderInfo.receipt, userId, isGroup: { $ne: true } });
            if (!own || Number(orderInfo.amount) !== Math.round(own.amount * 100)) {
                return res.json({ success: false, message: "Payment does not match this order" });
            }
            const paidOrder = await orderModel.findByIdAndUpdate(own._id, { payment: true });
            const manufacturingNotification = await forwardManufacturingOrder(own._id);
            await userModel.findByIdAndUpdate(userId, { cartData: {} });
            await clearOrderedCustomItems(userId, paidOrder?.items);
            return res.json({ success: true, message: "Payment Successful", manufacturingNotification });
        } else {
            return res.json({ success: false, message: "Payment Failed" });
        }
    } catch (error) {
        console.error("verifyRazorpay error:", error);
        return res.json({ success: false, message: error.message });
    }
};

// All orders data for admin panel (newest first)
const allOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({}).sort({ date: -1 });
        return res.json({ success: true, orders });
    } catch (error) {
        console.error("allOrders error:", error);
        return res.json({ success: false, message: error.message });
    }
};

// Order data for the frontend user (newest first)
const userOrders = async (req, res) => {
    try {
        const { userId } = req.body;
        const orders = await orderModel.find({ userId }).sort({ date: -1 });
        return res.json({ success: true, orders });
    } catch (error) {
        console.error("userOrders error:", error);
        return res.json({ success: false, message: error.message });
    }
};

// Update order status from admin panel
const updateStatus = async (req, res) => {
    try {
        const { orderId, status } = req.body;
        const order = await orderModel.findById(orderId);
        if (!order) {
            return res.json({ success: false, message: 'Order not found' });
        }
        // Design approval and group-order payment rules
        const blocked = statusBlock(order, status);
        if (blocked) {
            return res.json({ success: false, message: blocked });
        }
        await orderModel.findByIdAndUpdate(orderId, { status });
        return res.json({ success: true, message: 'Status Updated' });
    } catch (error) {
        console.error("updateStatus error:", error);
        return res.json({ success: false, message: error.message });
    }
};

const retryManufacturingEmail = async (req, res) => {
    try {
        const { orderId } = req.body;
        const order = await orderModel.findById(orderId);
        if (!order) {
            return res.json({ success: false, message: 'Order not found' });
        }

        const manufacturingNotification = await forwardManufacturingOrder(orderId);
        if (manufacturingNotification === 'sent') {
            return res.json({ success: true, message: 'Manufacturing email sent successfully' });
        }
        if (manufacturingNotification === 'sending') {
            return res.json({ success: true, message: 'Manufacturing email is already being sent' });
        }
        if (manufacturingNotification === 'pending') {
            return res.json({ success: false, message: 'This order is not ready for manufacturing yet' });
        }
        return res.json({ success: false, message: 'Manufacturing email could not be sent. Check the server email configuration and logs.' });
    } catch (error) {
        console.error("retryManufacturingEmail error:", error);
        return res.json({ success: false, message: error.message });
    }
};

export {
    placeOrder,
    placeRazorpayOrder,
    placeStripeOrder,
    allOrders,
    userOrders,
    updateStatus,
    verifyStripe,
    verifyRazorpay,
    retryManufacturingEmail
};
