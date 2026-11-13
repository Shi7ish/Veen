import { v2 as cloudinary } from "cloudinary";
import productModel from "../models/ProductModel.js";
import sizeCharts from "../config/sizeCharts.js";
import { SET_TYPES, SET_SIZES } from "../config/sets.js";

// Function for adding products
const addProducts = async (req, res) => {
    try {
        const { name, description, price, category, subCategory, sizes, bestseller } = req.body;

        const image1 = req.files && req.files.image1 && req.files.image1[0];
        const image2 = req.files && req.files.image2 && req.files.image2[0];
        const image3 = req.files && req.files.image3 && req.files.image3[0];
        const image4 = req.files && req.files.image4 && req.files.image4[0];

        const images = [image1, image2, image3, image4].filter((item) => item !== undefined);

        let imageURL = [];
        if (images.length > 0) {
            try {
                imageURL = await Promise.all(
                    images.map(async (item) => {
                        const result = await cloudinary.uploader.upload(item.path, { resource_type: "image" });
                        return result.secure_url;
                    })
                );
            } catch (cloudErr) {
                console.warn("Cloudinary upload failed or not configured, using fallback:", cloudErr.message);
                imageURL = images.map((item) =>
                    item.filename ? `/images/${item.filename}` : "https://placehold.co/600x600?text=Product+Image"
                );
            }
        }

        if (imageURL.length === 0) {
            imageURL = ["https://placehold.co/600x600?text=Product+Image"];
        }

        // Safe sizes parsing
        let parsedSizes = [];
        if (Array.isArray(sizes)) {
            parsedSizes = sizes;
        } else if (typeof sizes === "string") {
            try {
                const parsed = JSON.parse(sizes);
                parsedSizes = Array.isArray(parsed) ? parsed : [parsed];
            } catch {
                parsedSizes = sizes.split(",").map((s) => s.trim()).filter(Boolean);
            }
        }
        if (parsedSizes.length === 0) {
            parsedSizes = ["Standard"];
        }

        const productData = {
            name,
            description,
            price: Number(price) || 0,
            category: category || "General",
            subCategory: subCategory || category || "General",
            sizes: parsedSizes,
            bestseller: bestseller === "true" || bestseller === true,
            image: imageURL,
            date: Date.now(),
            available: true,
            variants: parsedSizes.map((s) => ({
                size: s,
                variantId: "",
                price: Number(price) || 0,
                available: true
            }))
        };

        const product = new productModel(productData);
        await product.save();
        res.json({ success: true, message: "Product added successfully", product });

    } catch (error) {
        console.error("addProducts error:", error);
        res.json({ success: false, message: error.message });
    }
};

// Function for listing products
const listProducts = async (req, res) => {
    try {
        const query = {};
        if (req.query.category) {
            query.category = req.query.category;
        }
        if (req.query.available !== undefined) {
            query.available = req.query.available === 'true';
        }

        const products = await productModel.find(query);
        res.json({ success: true, products, count: products.length });
    } catch (error) {
        console.error("listProducts error:", error);
        res.json({ success: false, message: error.message });
    }
};

// Function for removing products
const removeProducts = async (req, res) => {
    try {
        const id = req.body.id || req.query.id;
        if (!id) {
            return res.json({ success: false, message: "Product ID required" });
        }
        await productModel.findByIdAndDelete(id);
        res.json({ success: true, message: "Product removed" });
    } catch (error) {
        console.error("removeProducts error:", error);
        res.json({ success: false, message: error.message });
    }
};

// Function for single product info (with live stock checking)
const singleProduct = async (req, res) => {
    try {
        const productId = req.body.id || req.query.id;
        if (!productId) {
            return res.json({ success: false, message: "Product ID is required" });
        }

        const product = await productModel.findById(productId);
        if (!product) {
            return res.json({ success: false, message: "Product not found" });
        }

        // Check real-time stock from official store if remote product
        if (product.externalStore && product.handle) {
            try {
                const liveRes = await fetch(`https://${product.externalStore}/products/${product.handle}.js`, {
                    headers: { 'User-Agent': 'Mozilla/5.0' },
                    signal: AbortSignal.timeout(3000)
                });
                if (liveRes.ok) {
                    const liveData = await liveRes.json();
                    const isAvailable = Boolean(liveData.available);
                    let changed = false;

                    if (product.available !== isAvailable) {
                        product.available = isAvailable;
                        changed = true;
                    }

                    if (Array.isArray(liveData.variants) && Array.isArray(product.variants)) {
                        product.variants = product.variants.map((v) => {
                            const liveV = liveData.variants.find((lv) => String(lv.id) === String(v.variantId));
                            if (liveV && v.available !== liveV.available) {
                                changed = true;
                                return { ...v, available: Boolean(liveV.available) };
                            }
                            return v;
                        });
                    }

                    if (changed) {
                        await productModel.findByIdAndUpdate(productId, {
                            available: product.available,
                            variants: product.variants
                        });
                    }
                }
            } catch (liveErr) {
                // Silently fallback to existing data on network timeout
            }
        }

        res.json({ success: true, product });
    } catch (error) {
        console.error("singleProduct error:", error);
        res.json({ success: false, message: error.message });
    }
};

// Function for size charts used by the customization form
const getSizeCharts = (req, res) => {
    res.json({ success: true, sizeCharts, setTypes: SET_TYPES, setSizes: SET_SIZES });
};

export { addProducts, listProducts, removeProducts, singleProduct, getSizeCharts };
