import express from 'express';
import { importFromShopify, importFromJson, resetProducts, clearAllProducts, syncCatalogStock } from '../controller/importController.js';

const importRouter = express.Router();

importRouter.post('/shopify', importFromShopify);
importRouter.post('/json', importFromJson);
importRouter.post('/clear', clearAllProducts);
importRouter.post('/reset', resetProducts);
importRouter.post('/sync-stock', syncCatalogStock);

export default importRouter;
