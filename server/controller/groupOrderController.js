import crypto from "crypto";
import groupOrderModel from "../models/GroupOrderModel.js";
import productModel from "../models/ProductModel.js";
import { cleanImages } from "./customCartController.js";
import orderModel from "../models/OrderModel.js";
import { getSettings, requireNoReturn } from "../utils/settings.js";
import { splitPayment } from "../utils/orderGates.js";
import { GROUP_MIN_PIECES, GROUP_DISCOUNT_PERCENT, GROUP_MAX_PIECES, groupUnitPrice, groupTotal } from "../utils/groupPricing.js";
import { customPriceFor, productNameFor } from "../utils/productPricing.js";

const MAX_OPEN_GROUPS = 10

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

const respondError = (res, label, error) => {
    if (!error.isValidation) console.error(`${label} error:`, error)
    return res.json({ success: false, message: error.isValidation ? error.message : "Something went wrong. Please try again." })
}

const findProduct = async (id) => {
    try {
        return await productModel.findById(id)
    } catch {
        return null
    }
}

// Only plain tees can be ordered as a group (the discount is on tees)
const isGroupTee = (product) =>
    Boolean(product && !product.setType && product.garment === "tee" && product.available !== false)

const findGroupTee = async (id) => {
    const product = await findProduct(id)
    if (isGroupTee(product)) return product
    const name = String(product?.name || "")
    if (name.endsWith(" Plain")) {
        const customized = await productModel.findOne({
            name: `${name.slice(0, -" Plain".length)} Customized`
        })
        if (isGroupTee(customized)) return customized
    }
    return product
}

const findGroup = async (filter) => {
    try {
        return await groupOrderModel.findOne(filter)
    } catch {
        return null
    }
}

const rules = { minPieces: GROUP_MIN_PIECES, discountPercent: GROUP_DISCOUNT_PERCENT, maxPieces: GROUP_MAX_PIECES }

// Organizer view of a group: includes entries (without edit tokens) and the price
const organizerView = async (group, product, deliveryFee) => {
    const pieces = group.entries.length
    const price = product ? await customPriceFor(product) : 0
    return {
        _id: String(group._id),
        title: group.title,
        status: group.status,
        shareToken: group.shareToken,
        orderId: group.orderId || "",
        productId: group.productId,
        productName: product ? productNameFor(product) : "",
        productImage: product && Array.isArray(product.image) ? product.image[0] : "",
        colour: group.colour,
        design: group.design,
        entries: group.entries.map((e) => ({ entryId: e.entryId, name: e.name, size: e.size, addedAt: e.addedAt })),
        pieces,
        unitPrice: groupUnitPrice(price),
        normalPrice: price,
        total: groupTotal(price, pieces),
        deliveryCharge: deliveryFee,
        advance: splitPayment(Math.round(groupTotal(price, pieces) * 100) + Math.round(deliveryFee * 100)).advance / 100,
        balance: splitPayment(Math.round(groupTotal(price, pieces) * 100) + Math.round(deliveryFee * 100)).balance / 100,
        createdAt: group.createdAt,
        rules
    }
}

// ---------------- Organizer (logged in) ----------------

const createGroup = async (req, res) => {
    try {
        const { userId, productId, designType } = req.body

        const title = text(req.body.title, 60, "Event name")
        if (!title) fail("Please give your group order a name")

        const product = await findGroupTee(productId)
        if (!isGroupTee(product)) fail("Group orders are available for tees only")

        const colours = Array.isArray(product.colors) ? product.colors : []
        const colour = text(req.body.colour, 40, "Colour")
        if (!colour) fail("Please choose a colour")
        if (colours.length > 0 && !colours.includes(colour)) fail("Please choose a valid colour")

        let design
        if (designType === "own") {
            const designText = text(req.body.text, 60, "Name or text")
            const idea = text(req.body.idea, 500, "Idea")
            const images = cleanImages(req.body.images)
            if (!designText && !idea && images.length === 0) {
                fail("Add the text to print, describe your idea, or upload your logo")
            }
            design = { designType, text: designText, idea, readyDesign: "", images }
        } else if (designType === "ready") {
            const readyDesign = text(req.body.readyDesign, 100, "Design name")
            if (!readyDesign) fail("Tell us which VEEN design you want")
            design = { designType, text: "", idea: "", readyDesign, images: [] }
        } else {
            fail("Please choose a design option")
        }

        const open = await groupOrderModel.countDocuments({ organizerId: userId, status: { $ne: "ordered" } })
        if (open >= MAX_OPEN_GROUPS) fail(`You can have up to ${MAX_OPEN_GROUPS} open group orders`)

        const group = await groupOrderModel.create({
            organizerId: userId,
            shareToken: crypto.randomBytes(18).toString("base64url"),
            title,
            productId: String(product._id),
            colour,
            design,
            createdAt: Date.now()
        })
        return res.json({ success: true, groupId: String(group._id), shareToken: group.shareToken })
    } catch (error) {
        return respondError(res, "createGroup", error)
    }
}

const myGroups = async (req, res) => {
    try {
        const groups = await groupOrderModel.find({ organizerId: req.body.userId }).sort({ createdAt: -1 })
        const { deliveryFee } = await getSettings()
        const list = []
        for (const group of groups) {
            const view = await organizerView(group, await findProduct(group.productId), deliveryFee)
            const { entries, design, ...summary } = view
            list.push(summary)
        }
        return res.json({ success: true, groups: list, rules })
    } catch (error) {
        return respondError(res, "myGroups", error)
    }
}

const getGroup = async (req, res) => {
    try {
        const group = await findGroup({ _id: req.body.groupId, organizerId: req.body.userId })
        if (!group) fail("Group order not found")
        return res.json({ success: true, group: await organizerView(group, await findProduct(group.productId), (await getSettings()).deliveryFee) })
    } catch (error) {
        return respondError(res, "getGroup", error)
    }
}

// Organizer removes anyone's entry while the sheet is open
const removeEntry = async (req, res) => {
    try {
        const { userId, groupId, entryId } = req.body
        const result = await groupOrderModel.updateOne(
            { _id: groupId, organizerId: userId, status: "collecting" },
            { $pull: { entries: { entryId: String(entryId) } } }
        )
        if (result.modifiedCount === 0) fail("Entry not found, or the sheet is locked. Unlock it to remove entries.")
        return res.json({ success: true })
    } catch (error) {
        return respondError(res, "removeEntry", error)
    }
}

// Lock closes the sheet (needs the minimum pieces). Unlock opens it again.
const setLock = async (req, res) => {
    try {
        const { userId, groupId, action } = req.body
        if (action === "lock") {
            const result = await groupOrderModel.updateOne(
                { _id: groupId, organizerId: userId, status: "collecting", [`entries.${GROUP_MIN_PIECES - 1}`]: { $exists: true } },
                { $set: { status: "locked" } }
            )
            if (result.modifiedCount === 0) {
                const group = await findGroup({ _id: groupId, organizerId: userId })
                if (!group) fail("Group order not found")
                if (group.status !== "collecting") fail("This sheet is already closed")
                fail(`You need at least ${GROUP_MIN_PIECES} pieces before you can close the sheet`)
            }
        } else if (action === "unlock") {
            const result = await groupOrderModel.updateOne(
                { _id: groupId, organizerId: userId, status: "locked" },
                { $set: { status: "collecting" } }
            )
            if (result.modifiedCount === 0) fail("This sheet can't be reopened")
        } else {
            fail("Invalid action")
        }
        return res.json({ success: true })
    } catch (error) {
        return respondError(res, "setLock", error)
    }
}

const deleteGroup = async (req, res) => {
    try {
        const { userId, groupId } = req.body
        const result = await groupOrderModel.deleteOne({ _id: groupId, organizerId: userId, status: { $ne: "ordered" } })
        if (result.deletedCount === 0) fail("Group order not found, or it has already been ordered")
        return res.json({ success: true })
    } catch (error) {
        return respondError(res, "deleteGroup", error)
    }
}

// Delivery address typed by the organizer when placing the order
const cleanAddress = (raw) => {
    const a = raw && typeof raw === "object" ? raw : {}
    const field = (key, label, required, max = 100) => {
        const value = text(a[key], max, label)
        if (required && !value) fail(`Please enter ${label}`)
        return value
    }
    const address = {
        firstName: field("firstName", "first name", true),
        lastName: field("lastName", "last name", false),
        email: field("email", "your email", true),
        street: field("street", "the street address", true, 200),
        city: field("city", "the city", true),
        state: field("state", "the state", true),
        zipcode: field("zipcode", "the zipcode", true, 12),
        country: field("country", "the country", true),
        phone: field("phone", "a phone number", true, 20)
    }
    if (!/^\S+@\S+\.\S+$/.test(address.email)) fail("Please enter a valid email address")
    if (!/^[0-9+\-\s]{7,20}$/.test(address.phone)) fail("Please enter a valid phone number")
    return address
}

// Organizer: turn a closed size sheet into an order. Price, pieces and the
// advance are all worked out here from the database, never from the browser.
const placeGroupOrder = async (req, res) => {
    try {
        const { userId, groupId } = req.body
        const address = cleanAddress(req.body.address)
        requireNoReturn(true, req.body)

        // Claim the sheet first so a double click can't create two orders
        const group = await groupOrderModel.findOneAndUpdate(
            { _id: groupId, organizerId: userId, status: "locked", [`entries.${GROUP_MIN_PIECES - 1}`]: { $exists: true } },
            { $set: { status: "ordered" } },
            { new: false }
        ).catch(() => null)
        if (!group) {
            const existing = await findGroup({ _id: groupId, organizerId: userId })
            if (!existing) fail("Group order not found")
            if (existing.status === "ordered") fail("This group order has already been placed")
            if (existing.status === "collecting") fail("Please close the size sheet before placing the order")
            fail(`You need at least ${GROUP_MIN_PIECES} pieces to place a group order`)
        }

        try {
            const product = await findProduct(group.productId)
            if (!isGroupTee(product)) fail("This tee is no longer available for group orders")
            const pieces = group.entries.length
            if (pieces < GROUP_MIN_PIECES || pieces > GROUP_MAX_PIECES) fail("Invalid number of pieces")

            const sizes = Array.isArray(product.sizes) ? product.sizes : []
            const variants = Array.isArray(product.variants) ? product.variants : []
            for (const entry of group.entries) {
                const variant = variants.find((v) => v.size === entry.size)
                if (!sizes.includes(entry.size) || (variant && variant.available === false)) {
                    fail(`Size ${entry.size} (${entry.name}) is no longer available. Reopen the sheet and ask them to pick another size.`)
                }
            }

            const customizedPrice = await customPriceFor(product)
            const unitPrice = groupUnitPrice(customizedPrice)
            const { deliveryFee } = await getSettings()
            const totalPaise = Math.round(groupTotal(customizedPrice, pieces) * 100) + Math.round(deliveryFee * 100)
            const { advance, balance } = splitPayment(totalPaise)
            const design = group.design || {}

            const order = await orderModel.create({
                userId,
                items: [{
                    _id: String(product._id),
                    lineId: crypto.randomUUID(),
                    isCustom: true,
                    isGroup: true,
                    name: productNameFor(product),
                    price: unitPrice,
                    image: product.image,
                    category: product.category,
                    subCategory: product.subCategory,
                    externalStore: "",
                    size: "Group",
                    colour: group.colour,
                    quantity: pieces,
                    sizeSheet: group.entries.map((e) => ({ name: e.name, size: e.size })),
                    groupTitle: group.title,
                    customization: {
                        designType: design.designType,
                        text: design.text || "",
                        idea: design.idea || "",
                        readyDesign: design.readyDesign || "",
                        images: Array.isArray(design.images) ? design.images : []
                    },
                    design: { status: "pending_preview", previews: [], comments: [] }
                }],
                amount: totalPaise / 100,
                address,
                hasCustom: true,
                designStatus: "pending_preview",
                deliveryFee,
                noReturnAccepted: true,
                paymentMethod: "Razorpay (50% advance + balance)",
                payment: false,
                isGroup: true,
                groupId: String(group._id),
                advanceAmount: advance / 100,
                balanceAmount: balance / 100,
                date: Date.now()
            })
            await groupOrderModel.updateOne({ _id: group._id }, { $set: { orderId: String(order._id) } })
            return res.json({ success: true, orderId: String(order._id), advanceAmount: advance / 100, balanceAmount: balance / 100 })
        } catch (inner) {
            // Nothing was ordered: open the sheet again so the organizer can retry
            await groupOrderModel.updateOne({ _id: group._id, orderId: "" }, { $set: { status: "locked" } })
            throw inner
        }
    } catch (error) {
        return respondError(res, "placeGroupOrder", error)
    }
}

// Organizer: take back an order whose advance has not been paid
const cancelGroupOrder = async (req, res) => {
    try {
        const { userId, groupId } = req.body
        const group = await findGroup({ _id: groupId, organizerId: userId, status: "ordered" })
        if (!group || !group.orderId) fail("Group order not found")
        const removed = await orderModel.deleteOne({ _id: group.orderId, userId, isGroup: true, advancePaid: { $ne: true } })
        if (removed.deletedCount === 0) fail("This order can't be cancelled here because the advance is already paid")
        await groupOrderModel.updateOne({ _id: group._id }, { $set: { status: "locked", orderId: "" } })
        return res.json({ success: true })
    } catch (error) {
        return respondError(res, "cancelGroupOrder", error)
    }
}

// ---------------- Public size sheet (link only, no login) ----------------

const cleanEntry = async (group, body) => {
    const name = text(body.name, 40, "Name")
    if (!name) fail("Please enter your name")
    const product = await findProduct(group.productId)
    const sizes = product && Array.isArray(product.sizes) ? product.sizes : []
    const size = typeof body.size === "string" ? body.size : ""
    if (!sizes.includes(size)) fail("Please choose a valid size")
    return { name, size }
}

const sheetFilter = (req) => ({ shareToken: String(req.params.token || "") })

const getSheet = async (req, res) => {
    try {
        const group = await findGroup(sheetFilter(req))
        if (!group) fail("This size sheet link is not valid")
        const product = await findProduct(group.productId)
        return res.json({
            success: true,
            sheet: {
                title: group.title,
                status: group.status,
                productName: product ? product.name : "",
                productImage: product && Array.isArray(product.image) ? product.image[0] : "",
                sizes: product && Array.isArray(product.sizes) ? product.sizes : [],
                colour: group.colour,
                designText: group.design?.designType === "ready" ? group.design.readyDesign : group.design?.text || "",
                entries: group.entries.map((e) => ({ entryId: e.entryId, name: e.name, size: e.size })),
                pieces: group.entries.length,
                minPieces: GROUP_MIN_PIECES
            }
        })
    } catch (error) {
        return respondError(res, "getSheet", error)
    }
}

const sheetClosedReason = async (req) => {
    const group = await findGroup(sheetFilter(req))
    if (!group) return "This size sheet link is not valid"
    if (group.status !== "collecting") return "This size sheet is closed"
    if (group.entries.length >= GROUP_MAX_PIECES) return "This size sheet is full"
    return null
}

const addEntry = async (req, res) => {
    try {
        const group = await findGroup(sheetFilter(req))
        if (!group) fail("This size sheet link is not valid")
        if (group.status !== "collecting") fail("This size sheet is closed")
        const { name, size } = await cleanEntry(group, req.body)

        const entry = {
            entryId: crypto.randomBytes(9).toString("base64url"),
            name,
            size,
            editToken: crypto.randomBytes(18).toString("base64url"),
            addedAt: Date.now()
        }
        // One atomic update, so many people submitting at once never overwrite each other
        const updated = await groupOrderModel.findOneAndUpdate(
            { ...sheetFilter(req), status: "collecting", [`entries.${GROUP_MAX_PIECES - 1}`]: { $exists: false } },
            { $push: { entries: entry } }
        )
        if (!updated) fail((await sheetClosedReason(req)) || "Could not add your entry. Please try again.")

        return res.json({ success: true, entry: { entryId: entry.entryId, name, size }, entryToken: entry.editToken })
    } catch (error) {
        return respondError(res, "addEntry", error)
    }
}

const updateEntry = async (req, res) => {
    try {
        const group = await findGroup(sheetFilter(req))
        if (!group) fail("This size sheet link is not valid")
        if (group.status !== "collecting") fail("This size sheet is closed")
        const { name, size } = await cleanEntry(group, req.body)
        const entryId = String(req.body.entryId ?? "")
        const entryToken = String(req.body.entryToken ?? "")

        const result = await groupOrderModel.updateOne(
            { ...sheetFilter(req), status: "collecting", entries: { $elemMatch: { entryId, editToken: entryToken } } },
            { $set: { "entries.$.name": name, "entries.$.size": size } }
        )
        if (result.modifiedCount === 0 && result.matchedCount === 0) fail("You can only change your own entry")
        return res.json({ success: true, entry: { entryId, name, size } })
    } catch (error) {
        return respondError(res, "updateEntry", error)
    }
}

const deleteEntry = async (req, res) => {
    try {
        const entryId = String(req.body.entryId ?? "")
        const entryToken = String(req.body.entryToken ?? "")
        const result = await groupOrderModel.updateOne(
            { ...sheetFilter(req), status: "collecting" },
            { $pull: { entries: { entryId, editToken: entryToken } } }
        )
        if (result.modifiedCount === 0) fail("You can only remove your own entry while the sheet is open")
        return res.json({ success: true })
    } catch (error) {
        return respondError(res, "deleteEntry", error)
    }
}

export { createGroup, myGroups, getGroup, removeEntry, setLock, deleteGroup, placeGroupOrder, cancelGroupOrder, getSheet, addEntry, updateEntry, deleteEntry }
