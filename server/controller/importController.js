import productModel from '../models/ProductModel.js';

// Helper to strip HTML tags from descriptions
const cleanHtml = (html) => {
    if (!html) return '';
    return html.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
};

// Universal category extractor for ANY type of product (not just clothing!)
const extractCategories = (product) => {
    let rawCategory = (product.product_type || '').trim();

    // If product_type is missing, look through tags for category indicators
    if (!rawCategory && Array.isArray(product.tags)) {
        const categoryTag = product.tags.find(t => /^category:/i.test(t) || /^type:/i.test(t) || /^department:/i.test(t));
        if (categoryTag) {
            rawCategory = categoryTag.replace(/^(category|type|department):/i, '').trim();
        } else {
            // Find first clean non-internal tag
            const cleanTag = product.tags.find(t => 
                typeof t === 'string' &&
                /^[a-zA-Z0-9\s&-]+$/.test(t) &&
                !/^\d{2}\.\d{2}\.\d{2}/.test(t) &&
                !t.includes('::') &&
                !t.startsWith('#')
            );
            if (cleanTag) rawCategory = cleanTag;
        }
    }

    // Fallback if still empty: derive from title keywords
    if (!rawCategory) {
        const titleLower = (product.title || '').toLowerCase();
        if (/shoe|boot|sneaker|runner|sandal|flip flop|loafer/.test(titleLower)) rawCategory = 'Footwear';
        else if (/headphone|earbud|speaker|audio|sound/.test(titleLower)) rawCategory = 'Audio';
        else if (/watch|strap|band/.test(titleLower)) rawCategory = 'Watches';
        else if (/case|cover|protector|screen/.test(titleLower)) rawCategory = 'Cases & Covers';
        else if (/charger|cable|power|battery|hub/.test(titleLower)) rawCategory = 'Charging & Power';
        else if (/bag|backpack|wallet|tote|purse/.test(titleLower)) rawCategory = 'Bags & Accessories';
        else if (/cream|serum|lotion|cleanser|skincare|blush|lipstick/.test(titleLower)) rawCategory = 'Beauty & Skincare';
        else if (/coffee|tea|mug|cup/.test(titleLower)) rawCategory = 'Beverages';
        else if (/shirt|tee|hoodie|jacket|pant|trouser|dress/.test(titleLower)) rawCategory = 'Apparel';
        else rawCategory = 'General';
    }

    // Capitalize primary category
    const category = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1);

    // Secondary sub-category / tag
    let rawSubCategory = '';
    if (Array.isArray(product.tags)) {
        const subTag = product.tags.find(t =>
            typeof t === 'string' &&
            /^[a-zA-Z0-9\s&-]+$/.test(t) &&
            t.toLowerCase() !== rawCategory.toLowerCase() &&
            !/^\d{2}\.\d{2}\.\d{2}/.test(t) &&
            !t.includes('::') &&
            !t.startsWith('#')
        );
        if (subTag) rawSubCategory = subTag;
    }
    if (!rawSubCategory) {
        rawSubCategory = category;
    }
    const subCategory = rawSubCategory.charAt(0).toUpperCase() + rawSubCategory.slice(1);

    return { category, subCategory };
};

// 1. Import ALL products from any Shopify Store (with multi-page pagination)
export const importFromShopify = async (req, res) => {
    try {
        let { storeUrl, maxProducts = 0, replaceExisting = true } = req.body;

        if (!storeUrl) {
            return res.json({ success: false, message: 'Please provide a valid store domain or URL (e.g. allbirds.com or your-brand.myshopify.com).' });
        }

        // Clean domain
        storeUrl = storeUrl.trim().toLowerCase();
        storeUrl = storeUrl.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
        const targetDomain = storeUrl;

        let allShopifyProducts = [];
        let page = 1;
        const perPage = 250;
        const targetLimit = Number(maxProducts) > 0 ? Number(maxProducts) : 1000;

        console.log(`Starting full catalog import from ${targetDomain}...`);

        while (allShopifyProducts.length < targetLimit) {
            const endpoint = `https://${targetDomain}/products.json?limit=${perPage}&page=${page}`;
            let response;
            try {
                response = await fetch(endpoint, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                    }
                });
            } catch (fetchErr) {
                console.error(`Fetch error at page ${page}:`, fetchErr.message);
                break;
            }

            if (!response.ok) {
                console.warn(`Response returned status ${response.status} at page ${page}`);
                break;
            }

            const data = await response.json();
            const batch = data.products || [];

            if (batch.length === 0) {
                break; // No more products found
            }

            allShopifyProducts.push(...batch);
            console.log(`Fetched page ${page}: ${batch.length} products (Total so far: ${allShopifyProducts.length})`);

            if (batch.length < perPage) {
                break; // Reached end of catalog
            }

            page++;
            if (page > 10) break; // Safety cap at 2,500 products
        }

        if (allShopifyProducts.length === 0) {
            return res.json({
                success: false,
                message: `Could not retrieve products from https://${targetDomain}/products.json. Check domain or permissions.`
            });
        }

        // If user set a specific max limit, trim to that
        if (Number(maxProducts) > 0 && allShopifyProducts.length > Number(maxProducts)) {
            allShopifyProducts = allShopifyProducts.slice(0, Number(maxProducts));
        }

        const mappedProducts = allShopifyProducts.map((p) => {
            const { category, subCategory } = extractCategories(p);

            const images = (p.images && p.images.length > 0)
                ? p.images.map((img) => img.src)
                : ['https://placehold.co/600x600?text=No+Image'];

            const variants = (p.variants || []).map((v) => ({
                size: (v.title && v.title !== 'Default Title') ? v.title : 'Standard',
                variantId: String(v.id),
                price: Number(v.price) || 0,
                sku: v.sku || '',
                available: v.available !== undefined ? Boolean(v.available) : true
            }));

            const isAvailable = variants.length > 0 ? variants.some((v) => v.available) : true;
            const sizes = variants.map((v) => v.size).filter((s, idx, arr) => arr.indexOf(s) === idx);
            const price = variants.length > 0 ? variants[0].price : 0;
            const externalVariantId = variants.length > 0 ? variants[0].variantId : '';
            const externalUrl = `https://${targetDomain}/products/${p.handle}`;

            return {
                name: p.title,
                description: cleanHtml(p.body_html) || p.title,
                price: Number(price),
                image: images,
                category,
                subCategory,
                sizes: sizes.length > 0 ? sizes : ['Standard'],
                bestseller: Boolean(p.tags && p.tags.some(t => /best|popular|featured/i.test(t))),
                date: p.published_at ? new Date(p.published_at).getTime() : Date.now(),
                externalUrl,
                externalStore: targetDomain,
                externalVariantId,
                handle: p.handle || '',
                available: isAvailable,
                variants
            };
        });

        if (replaceExisting) {
            await productModel.deleteMany({});
            console.log('Cleared existing catalog.');
        }

        const inserted = await productModel.insertMany(mappedProducts);

        // Summarize detected categories
        const categoryCounts = {};
        mappedProducts.forEach(p => {
            categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
        });

        return res.json({
            success: true,
            message: `Successfully imported ${inserted.length} products from ${targetDomain}!`,
            count: inserted.length,
            store: targetDomain,
            categories: categoryCounts
        });
    } catch (error) {
        console.error('Shopify import error:', error);
        return res.json({ success: false, message: error.message });
    }
};

// 2. Import from custom JSON array (any categories)
export const importFromJson = async (req, res) => {
    try {
        const { products, replaceExisting = true } = req.body;

        if (!Array.isArray(products) || products.length === 0) {
            return res.json({ success: false, message: 'Products payload must be a non-empty array.' });
        }

        const validated = products.map((item) => ({
            name: item.name || 'Unnamed Product',
            description: item.description || '',
            price: Number(item.price) || 0,
            image: Array.isArray(item.image) ? item.image : [item.image || 'https://placehold.co/600x600'],
            category: item.category || 'General',
            subCategory: item.subCategory || item.category || 'Standard',
            sizes: Array.isArray(item.sizes) ? item.sizes : (item.sizes ? [String(item.sizes)] : ['Standard']),
            bestseller: Boolean(item.bestseller),
            date: item.date || Date.now(),
            externalUrl: item.externalUrl || '',
            externalStore: item.externalStore || '',
            externalVariantId: item.externalVariantId || '',
            variants: Array.isArray(item.variants) ? item.variants : [],
            customizable: item.customizable !== false,
            customPrice: item.customPrice === undefined ? null : Number(item.customPrice),
            colors: Array.isArray(item.colors) ? item.colors : [],
            sizeChart: item.sizeChart || '',
            setType: item.setType || '',
            garment: item.garment || ''
        }));

        if (replaceExisting) {
            await productModel.deleteMany({});
        }

        const inserted = await productModel.insertMany(validated);
        return res.json({
            success: true,
            message: `Successfully imported ${inserted.length} products!`,
            count: inserted.length
        });
    } catch (error) {
        console.error('JSON import error:', error);
        return res.json({ success: false, message: error.message });
    }
};

// 3. Clear all products
export const clearAllProducts = async (req, res) => {
    try {
        const result = await productModel.deleteMany({});
        return res.json({ success: true, message: `Removed all ${result.deletedCount} products from the database.` });
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
};

// 4. Reset products to default seed
export const resetProducts = async (req, res) => {
    try {
        await productModel.deleteMany({});
        const { autoSeedProducts } = await import('../config/seed.js');
        await autoSeedProducts();
        const count = await productModel.countDocuments();
        return res.json({ success: true, message: `Catalog reset to default dataset (${count} products).` });
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
};

// 5. Bulk Sync Stock across the catalog from remote store
export const syncCatalogStock = async (req, res) => {
    try {
        const stores = await productModel.distinct('externalStore');
        const activeStores = stores.filter(Boolean);

        let totalUpdated = 0;

        for (const store of activeStores) {
            let page = 1;
            while (page <= 5) {
                const endpoint = `https://${store}/products.json?limit=250&page=${page}`;
                let resp;
                try {
                    resp = await fetch(endpoint, {
                        headers: { 'User-Agent': 'Mozilla/5.0' },
                        signal: AbortSignal.timeout(5000)
                    });
                } catch {
                    break;
                }
                if (!resp.ok) break;

                const data = await resp.json();
                const remoteProducts = data.products || [];
                if (remoteProducts.length === 0) break;

                for (const rp of remoteProducts) {
                    const variants = (rp.variants || []).map((v) => ({
                        size: (v.title && v.title !== 'Default Title') ? v.title : 'Standard',
                        variantId: String(v.id),
                        price: Number(v.price) || 0,
                        sku: v.sku || '',
                        available: v.available !== undefined ? Boolean(v.available) : true
                    }));
                    const isAvailable = variants.length > 0 ? variants.some(v => v.available) : true;

                    const resUpdate = await productModel.updateOne(
                        { externalStore: store, handle: rp.handle },
                        { $set: { available: isAvailable, variants: variants } }
                    );
                    if (resUpdate.modifiedCount > 0) totalUpdated++;
                }

                if (remoteProducts.length < 250) break;
                page++;
            }
        }

        return res.json({ success: true, message: `Stock synchronized. Updated ${totalUpdated} products.` });
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
};
