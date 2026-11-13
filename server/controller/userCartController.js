import userModel from "../models/UserModel.js";

// Add products to cart
const addToCart = async (req, res) => {
    try {
        const { userId, itemID, size } = req.body;
        const userData = await userModel.findById(userId);
        if (!userData) {
            return res.json({ success: false, message: 'User not found' });
        }
        let cartData = userData.cartData || {};
        if (cartData[itemID]) {
            if (cartData[itemID][size]) {
                cartData[itemID][size] += 1;
            } else {
                cartData[itemID][size] = 1;
            }
        } else {
            cartData[itemID] = {};
            cartData[itemID][size] = 1;
        }
        await userModel.findByIdAndUpdate(userId, { cartData });

        return res.json({ success: true, message: 'Added to cart' });
    } catch (error) {
        console.error("addToCart error:", error);
        return res.json({ success: false, message: error.message });
    }
};

// Update user cart
const updateCart = async (req, res) => {
    try {
        const { userId, itemID, size, quantity } = req.body;
        const userData = await userModel.findById(userId);
        if (!userData) {
            return res.json({ success: false, message: 'User not found' });
        }
        let cartData = userData.cartData || {};

        if (quantity <= 0) {
            if (cartData[itemID]) {
                delete cartData[itemID][size];
                if (Object.keys(cartData[itemID]).length === 0) {
                    delete cartData[itemID];
                }
            }
        } else {
            if (!cartData[itemID]) {
                cartData[itemID] = {};
            }
            cartData[itemID][size] = Number(quantity);
        }

        await userModel.findByIdAndUpdate(userId, { cartData });

        return res.json({ success: true, message: 'Cart Updated' });
    } catch (error) {
        console.error("updateCart error:", error);
        return res.json({ success: false, message: error.message });
    }
};

// Get products from user cart
const getUserCart = async (req, res) => {
    try {
        const { userId } = req.body;
        const userData = await userModel.findById(userId);
        if (!userData) {
            return res.json({ success: false, message: 'User not found' });
        }
        const cartData = userData.cartData || {};

        return res.json({ success: true, cartData });
    } catch (error) {
        console.error("getUserCart error:", error);
        return res.json({ success: false, message: error.message });
    }
};

export { addToCart, updateCart, getUserCart };
