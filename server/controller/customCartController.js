import crypto from "crypto";
import userModel from "../models/UserModel.js";
import productModel from "../models/ProductModel.js";
import { SET_TYPES, SET_SIZES } from "../config/sets.js";

const MAX_QTY = 20
const MAX_LINES = 20
const MAX_IMAGES = 3
const IMAGE_FOLDER = "veen/custom-designs/"

// Throw a validation error with a message that is safe to show to the customer
const fail = (message) => {
    const error = new Error(message)
    error.isValidation = true
    throw error
}

const text = (value, max, label) => {
    const out = String(value ?? "").trim()
    if (out.length > max) fail(`${label} must be ${max} characters or fewer`)
    return out
}

const quantityOf = (value) => {
    const qty = Number(value)
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) fail(`Quantity must be between 1 and ${MAX_QTY}`)
    return qty
}

// Only accept images that came from our own upload route (Cloudinary, veen/custom-designs folder)
const cleanImages = (images) => {
    if (images === undefined || images === null) return []
    if (!Array.isArray(images)) fail("Invalid images")
    if (images.length > MAX_IMAGES) fail(`You can attach up to ${MAX_IMAGES} images`)
    const cloud = process.env.CLOUDINARY_NAME
    const prefix = cloud ? `https://res.cloudinary.com/${cloud}/` : "https://res.cloudinary.com/"
    return images.map((img) => {
        const url = typeof img?.url === "string" ? img.url : ""
        const publicId = typeof img?.publicId === "string" ? img.publicId : ""
        if (!url.startsWith(prefix) || !publicId.startsWith(IMAGE_FOLDER) || !url.includes(publicId)) {
            fail("Invalid image. Please upload it again.")
        }
        return { url, publicId }
    })
}

// A set has one size per person (and an optional name for each tee)
const cleanMembers = (product, raw) => {
    const setType = SET_TYPES[product.setType]
    const sizeOptions = SET_SIZES[product.garment]
    if (!setType || !sizeOptions) fail("This set is not available right now")
    if (!Array.isArray(raw) || raw.length !== setType.members.length) {
        fail(`Please choose a size for each of the ${setType.members.length} people`)
    }
    return setType.members.map((member, i) => {
        const entry = raw[i] || {}
        const size = typeof entry.size === "string" ? entry.size : ""
        if (!sizeOptions[member.role].includes(size)) fail(`Please choose a valid size for ${member.label}`)
        const name = text(entry.name, 30, `${member.label}'s name`)
        return { role: member.role, label: member.label, size, name }
    })
}

const respondError = (res, label, error) => {
    if (!error.isValidation) console.error(`${label} error:`, error)
    return res.json({ success: false, message: error.isValidation ? error.message : "Something went wrong. Please try again." })
}

const loadCart = async (userId) => {
    const user = await userModel.findById(userId)
    if (!user) fail("User not found")
    return Array.isArray(user.customCart) ? user.customCart : []
}

// Add a customized item to the user's custom cart
const addCustomItem = async (req, res) => {
    try {
        const { userId, productId, size, colour, designType, readyDesign, images } = req.body

        let product = null
        try {
            product = await productModel.findById(productId)
        } catch {
            product = null
        }
        if (!product) fail("Product not found")
        if (product.available === false) fail("This product is currently unavailable")

        const sizes = Array.isArray(product.sizes) ? product.sizes : []
        const isSet = Boolean(product.setType)
        let lineSize = size
        let members = []
        if (isSet) {
            members = cleanMembers(product, req.body.members)
            lineSize = sizes[0]
        } else {
            if (!sizes.includes(size)) fail("Please choose a valid size")
            const variant = Array.isArray(product.variants) ? product.variants.find((v) => v.size === size) : null
            if (variant && variant.available === false) fail("This size is currently out of stock")
        }

        const colours = Array.isArray(product.colors) ? product.colors : []
        const chosenColour = text(colour, 40, "Colour")
        if (!chosenColour) fail("Please choose a colour")
        if (colours.length > 0 && !colours.includes(chosenColour)) fail("Please choose a valid colour")

        let designText = ""
        let idea = ""
        let readyName = ""
        let cleanedImages = []
        if (designType === "own") {
            designText = text(req.body.text, 60, "Name or text")
            idea = text(req.body.idea, 500, "Idea")
            cleanedImages = cleanImages(images)
            if (!designText && !idea && cleanedImages.length === 0 && !members.some((m) => m.name)) {
                fail("Add a name/text, describe your idea, or upload a reference image")
            }
        } else if (designType === "ready") {
            readyName = text(readyDesign, 100, "Design name")
            if (!readyName) fail("Tell us which VEEN design you want")
        } else {
            fail("Please choose a design option")
        }

        const quantity = req.body.quantity === undefined ? 1 : quantityOf(req.body.quantity)
        if (isSet && quantity !== 1) fail("Sets are ordered one at a time. Add another set for more.")

        const cart = await loadCart(userId)
        if (cart.length >= MAX_LINES) fail(`Your custom cart is full (${MAX_LINES} items max)`)

        const item = {
            lineId: crypto.randomUUID(),
            productId: String(product._id),
            size: lineSize,
            ...(isSet ? { members } : {}),
            colour: chosenColour,
            designType,
            text: designText,
            idea,
            readyDesign: readyName,
            images: cleanedImages,
            quantity,
            addedAt: Date.now()
        }
        const items = [...cart, item]
        await userModel.findByIdAndUpdate(userId, { customCart: items })

        return res.json({ success: true, message: "Customized item added to cart", items })
    } catch (error) {
        return respondError(res, "addCustomItem", error)
    }
}

// Change the quantity of a custom cart line (0 removes it)
const updateCustomItem = async (req, res) => {
    try {
        const { userId, lineId } = req.body
        const cart = await loadCart(userId)
        const existing = cart.find((i) => i.lineId === lineId)
        if (!existing) fail("Item not found in your cart")

        const raw = Number(req.body.quantity)
        if (existing.members && raw !== 0 && raw !== 1) fail("Sets are ordered one at a time. Add another set for more.")
        let items
        if (raw === 0) {
            items = cart.filter((i) => i.lineId !== lineId)
        } else {
            const quantity = quantityOf(raw)
            items = cart.map((i) => (i.lineId === lineId ? { ...i, quantity } : i))
        }
        await userModel.findByIdAndUpdate(userId, { customCart: items })

        return res.json({ success: true, message: "Cart Updated", items })
    } catch (error) {
        return respondError(res, "updateCustomItem", error)
    }
}

// Remove a line from the custom cart
const removeCustomItem = async (req, res) => {
    try {
        const { userId, lineId } = req.body
        const cart = await loadCart(userId)
        const items = cart.filter((i) => i.lineId !== lineId)
        await userModel.findByIdAndUpdate(userId, { customCart: items })

        return res.json({ success: true, message: "Item removed", items })
    } catch (error) {
        return respondError(res, "removeCustomItem", error)
    }
}

// Get the user's custom cart
const getCustomCart = async (req, res) => {
    try {
        const items = await loadCart(req.body.userId)
        return res.json({ success: true, items })
    } catch (error) {
        return respondError(res, "getCustomCart", error)
    }
}

export { addCustomItem, updateCustomItem, removeCustomItem, getCustomCart, cleanImages }
