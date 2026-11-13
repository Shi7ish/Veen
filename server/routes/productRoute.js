import express from "express"
import { addProducts, listProducts, removeProducts, singleProduct, getSizeCharts } from "../controller/productContoller.js"
import upload from "../middleware/multer.js"
import authAdmin from "../middleware/authUser.js"

const productRouter = express.Router()

productRouter.post('/add',authAdmin,upload.fields([{name : "image1", maxCount : 1},{name : "image2", maxCount : 1},{name : "image3", maxCount : 1},{name : "image4", maxCount : 1}]),addProducts)
productRouter.get('/list',listProducts)
productRouter.post('/remove',authAdmin,removeProducts)
productRouter.route('/single').get(singleProduct).post(singleProduct)
productRouter.get('/size-chart',getSizeCharts)

export default productRouter