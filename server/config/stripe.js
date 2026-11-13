import Stripe from "stripe";

let client = null
if (process.env.STRIPE_SECRET_KEY && !process.env.STRIPE_SECRET_KEY.includes("dummy")) {
    try {
        client = new Stripe(process.env.STRIPE_SECRET_KEY)
    } catch (e) {
        console.warn("Stripe initialization warning:", e.message)
    }
}

export default client
