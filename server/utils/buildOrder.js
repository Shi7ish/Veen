import userModel from "../models/UserModel.js";
import productModel from "../models/ProductModel.js";
import { customPriceFor, productNameFor } from "./productPricing.js";

const MAX_QTY = 100

const fail = (message) => {
    const error = new Error(message)
    error.isValidation = true
    throw error
}

const findProduct = async (id) => {
    try {
        return await productModel.findById(id)
    } catch {
        return null
    }
}

const checkSize = (product, size) => {
    const sizes = Array.isArray(product.sizes) ? product.sizes : []
    if (sizes.length > 0 && !sizes.includes(size)) {
        fail(`Size ${size} is not available for ${product.name}`)
    }
    const variant = Array.isArray(product.variants) ? product.variants.find((v) => v.size === size) : null
    if ((variant && variant.available === false) || product.available === false) {
        fail(`${product.name} (${size}) is currently out of stock`)
    }
}

// Builds the order items and the amount on the server, from the database.
// Prices and customization details are never taken from the browser:
//  - regular items: the browser only says which product, size and quantity
//  - customized items: read from the user's saved custom cart
// Returns { items, amount, hasCustom }.
export const buildOrder = async (userId, clientItems, deliveryCharge) => {
    const user = await userModel.findById(userId)
    if (!user) fail("User not found")

    const items = []

    for (const entry of Array.isArray(clientItems) ? clientItems : []) {
        const id = String(entry?._id ?? "")
        const size = String(entry?.size ?? "")
        const quantity = Number(entry?.quantity)
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) {
            fail(`Quantity must be between 1 and ${MAX_QTY}`)
        }

        const product = await findProduct(id)
        if (!product) fail("A product in your cart no longer exists. Please remove it and try again.")
        checkSize(product, size)

        items.push({
            _id: String(product._id),
            name: productNameFor(product),
            price: product.price,
            image: product.image,
            category: product.category,
            subCategory: product.subCategory,
            externalStore: product.externalStore || "",
            size,
            quantity
        })
    }

    const customLines = Array.isArray(user.customCart) ? user.customCart : []
    for (const line of customLines) {
        const product = await findProduct(line.productId)
        if (!product || !product.customizable) {
            fail("A customized item in your cart is no longer available. Please remove it and try again.")
        }
        checkSize(product, line.size)

        items.push({
            _id: String(product._id),
            lineId: line.lineId,
            isCustom: true,
            name: productNameFor(product),
            price: await customPriceFor(product),
            image: product.image,
            category: product.category,
            subCategory: product.subCategory,
            externalStore: "",
            size: line.size,
            colour: line.colour,
            ...(Array.isArray(line.members) && line.members.length > 0 ? { members: line.members } : {}),
            quantity: line.quantity,
            customization: {
                designType: line.designType,
                text: line.text || "",
                idea: line.idea || "",
                readyDesign: line.readyDesign || "",
                images: Array.isArray(line.images) ? line.images : []
            },
            design: { status: "pending_preview", previews: [], comments: [] }
        })
    }

    if (items.length === 0) fail("Your cart is empty")

    const itemsTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    return {
        items,
        amount: Math.round((itemsTotal + deliveryCharge) * 100) / 100,
        hasCustom: customLines.length > 0
    }
}

// Removes the customized lines that were just ordered from the user's custom cart.
// Lines added after the order was created are kept.
export const clearOrderedCustomItems = async (userId, orderItems) => {
    const ordered = new Set((orderItems || []).filter((i) => i.lineId).map((i) => i.lineId))
    if (ordered.size === 0) return
    const user = await userModel.findById(userId)
    if (!user) return
    const remaining = (Array.isArray(user.customCart) ? user.customCart : []).filter((l) => !ordered.has(l.lineId))
    await userModel.findByIdAndUpdate(userId, { customCart: remaining })
}
