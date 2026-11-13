import express from 'express'
import authAdmin from '../middleware/authUser.js'
import { publicSettings, updateSettings } from '../controller/settingsController.js'

const settingsRouter = express.Router()

settingsRouter.get('/', publicSettings)
settingsRouter.post('/update', (req, res, next) => { req.body = req.body || {}; next() }, authAdmin, updateSettings)

export default settingsRouter
