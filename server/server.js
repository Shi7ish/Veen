import express from 'express'
import cors from 'cors'
/*
CORS stands for Cross-Origin Resource Sharing.
It’s a mechanism that allows a web application running in one domain (origin) to access resources (like APIs) from a different domain.
*/ 

import 'dotenv/config'
import path from 'path'
import { fileURLToPath } from 'url'
import connectDB from './config/mongodb.js'
import { autoSeedProducts } from './config/seed.js'
import connectCloudinary from './config/cloudinary.js'
import userRouter from './routes/userRoute.js'
import productRouter from './routes/productRoute.js'
import cartRouter from './routes/cartRoute.js'
import orderRouter from './routes/orderRoute.js'
import importRouter from './routes/importRoute.js'
import customRouter from './routes/customRoute.js'
import groupRouter from './routes/groupRoute.js'
import settingsRouter from './routes/settingsRoute.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// App Config
const app = express()
const port = process.env.PORT || 4000
connectDB()
connectCloudinary()

// Middleware
app.use(express.json()) // by doing this all the request will be parsed in json format
app.use(cors()) // by doing this we can access from any IP
app.use('/images', express.static(path.join(__dirname, '../client/src/assets')))

// API endpoints
app.use('/api/user',userRouter)
app.use('/api/product',productRouter)
app.use('/api/cart',cartRouter)
app.use('/api/order',orderRouter)
app.use('/api/import',importRouter)
app.use('/api/custom',customRouter)
app.use('/api/group',groupRouter)
app.use('/api/settings',settingsRouter)

app.get('/',(req,res)=>{
    res.send('API is working')
})

// connection of the server 
app.listen(port, ()=>{
    console.log("Server is live at port : ",port);  
})