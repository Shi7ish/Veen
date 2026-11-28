import express from 'express'
import {placeOrder, placeRazorpayOrder, placeStripeOrder, allOrders, userOrders,updateStatus, verifyStripe, verifyRazorpay, retryManufacturingEmail} from '../controller/orderController.js'
import authAdmin from './../middleware/authUser.js';
import authUser from '../middleware/auth.js';
import customerUpload from '../middleware/customerUpload.js';
import { sendPreview, respondToDesign } from '../controller/designController.js';
import { payGroupOrder, verifyGroupPayment } from '../controller/groupPaymentController.js';

const orderRouter = express.Router()

// Admin Features
orderRouter.post('/list',authAdmin,allOrders)   
orderRouter.post('/status',authAdmin,updateStatus)   
orderRouter.post('/manufacturing/retry',authAdmin,retryManufacturingEmail)
orderRouter.post('/design/preview',authAdmin,customerUpload,sendPreview)

// Payment Features
orderRouter.post('/place',authUser,placeOrder)
orderRouter.post('/stripe',authUser,placeStripeOrder)
orderRouter.post('/razorpay',authUser,placeRazorpayOrder)
orderRouter.post('/group-pay',authUser,payGroupOrder)
orderRouter.post('/group-verify',authUser,verifyGroupPayment)

// User Feature
orderRouter.post('/userorders',authUser,userOrders)
orderRouter.post('/design/respond',authUser,respondToDesign)

// Verify Payment
orderRouter.post('/verifyStripe',authUser,verifyStripe)
orderRouter.post('/verifyRazorpay',authUser,verifyRazorpay)

export default orderRouter