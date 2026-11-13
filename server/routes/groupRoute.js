import express from 'express'
import authUser from '../middleware/auth.js'
import { rateLimit } from '../utils/rateLimit.js'
import {
    createGroup, myGroups, getGroup, removeEntry, setLock, deleteGroup, placeGroupOrder, cancelGroupOrder,
    getSheet, addEntry, updateEntry, deleteEntry
} from '../controller/groupOrderController.js'

const groupRouter = express.Router()

const ensureBody = (req, res, next) => {
    req.body = req.body || {}
    next()
}

// Organizer (logged in)
groupRouter.post('/create', ensureBody, authUser, createGroup)
groupRouter.post('/mine', ensureBody, authUser, myGroups)
groupRouter.post('/get', ensureBody, authUser, getGroup)
groupRouter.post('/remove-entry', ensureBody, authUser, removeEntry)
groupRouter.post('/lock', ensureBody, authUser, setLock)
groupRouter.post('/delete', ensureBody, authUser, deleteGroup)
groupRouter.post('/place', ensureBody, authUser, placeGroupOrder)
groupRouter.post('/cancel-order', ensureBody, authUser, cancelGroupOrder)

// Public size sheet (anyone with the link)
const sheetWrites = rateLimit({ windowMs: 10 * 60 * 1000, max: 120 })
groupRouter.get('/sheet/:token', getSheet)
groupRouter.post('/sheet/:token/add', ensureBody, sheetWrites, addEntry)
groupRouter.post('/sheet/:token/update', ensureBody, sheetWrites, updateEntry)
groupRouter.post('/sheet/:token/delete', ensureBody, sheetWrites, deleteEntry)

export default groupRouter
