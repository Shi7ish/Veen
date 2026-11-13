import Razorpay from "razorpay";

let client = null
if (process.env.RAZORPAY_KEY_ID && !process.env.RAZORPAY_KEY_ID.includes("dummy")) {
    try {
        client = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_SECRET_KEY })
    } catch (e) {
        console.warn("Razorpay initialization warning:", e.message)
    }
}

export default client
