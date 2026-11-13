import express from 'express'
import { uploadDesignImages } from '../controller/customUploadController.js'
import { addCustomItem, updateCustomItem, removeCustomItem, getCustomCart } from '../controller/customCartController.js'
import customerUpload from '../middleware/customerUpload.js'
import authUser from '../middleware/auth.js'

const customRouter = express.Router()

// Express 5 leaves req.body undefined when a request has no parsed body, and authUser writes to it
const ensureBody = (req, res, next) => {
    req.body = req.body || {}
    next()
}

customRouter.post('/upload', ensureBody, authUser, customerUpload, uploadDesignImages)

// Custom cart
customRouter.post('/cart/get', ensureBody, authUser, getCustomCart)
customRouter.post('/cart/add', ensureBody, authUser, addCustomItem)
customRouter.post('/cart/update', ensureBody, authUser, updateCustomItem)
customRouter.post('/cart/remove', ensureBody, authUser, removeCustomItem)

export default customRouter
