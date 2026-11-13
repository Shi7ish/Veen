import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import productModel from '../models/ProductModel.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const autoSeedProducts = async () => {
    try {
        const count = await productModel.countDocuments();
        if (count > 0) return;

        const assetsPath = path.join(__dirname, '../../client/src/assets/assets.js');
        if (!fs.existsSync(assetsPath)) return;

        const content = fs.readFileSync(assetsPath, 'utf8');
        const idx = content.indexOf('export const products = [');
        if (idx === -1) return;

        let raw = content.slice(idx + 'export const products = '.length).trim();
        raw = raw.replace(/image\s*:\s*\[([^\]]+)\]/g, (m, g1) => {
            const urls = g1.split(',').map(s => JSON.stringify('http://localhost:4000/images/' + s.trim() + '.png')).join(',');
            return 'image: [' + urls + ']';
        });

        const products = eval(raw);
        const cleaned = products.map(({ _id, ...rest }) => rest);
        await productModel.insertMany(cleaned);
        console.log(`Auto-seeded ${cleaned.length} sample products into database.`);
    } catch (error) {
        console.error('Error auto-seeding products:', error.message);
    }
};

