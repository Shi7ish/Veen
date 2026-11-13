import mongoose from "mongoose";

// One person's piece on the size sheet. editToken lets that person edit or
// remove only their own entry; it is never sent to anyone else.
const entrySchema = new mongoose.Schema({
    entryId: { type: String, required: true },
    name: { type: String, required: true },
    size: { type: String, required: true },
    editToken: { type: String, required: true },
    addedAt: { type: Number, required: true }
}, { _id: false })

const groupOrderSchema = new mongoose.Schema({
    organizerId: { type: String, required: true, index: true },
    shareToken: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    productId: { type: String, required: true },
    colour: { type: String, required: true },
    design: { type: Object, required: true },
    // collecting: the sheet is open | locked: organizer closed it | ordered: order placed
    status: { type: String, default: 'collecting' },
    entries: { type: [entrySchema], default: [] },
    orderId: { type: String, default: '' },
    createdAt: { type: Number, required: true }
}, { minimize: false })

const groupOrderModel = mongoose.models.groupOrder || mongoose.model("groupOrder", groupOrderSchema)

export default groupOrderModel
