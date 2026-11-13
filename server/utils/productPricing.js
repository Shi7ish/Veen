import productModel from "../models/ProductModel.js";

export const productNameFor = (product) =>
    String(product.name || "").replace(/ (?:Plain|Customized)$/, "");

export const customPriceFor = async (product) => {
    if (product.customPrice !== undefined && product.customPrice !== null) {
        return Number(product.customPrice);
    }

    const name = String(product.name || "");
    const plainSuffix = " Plain";
    const customizedSuffix = " Customized";
    const baseName = name.endsWith(plainSuffix)
        ? name.slice(0, -plainSuffix.length)
        : name.endsWith(customizedSuffix)
            ? name.slice(0, -customizedSuffix.length)
            : "";

    if (baseName) {
        const customizedProduct = await productModel.findOne({ name: `${baseName} Customized` });
        if (customizedProduct) return customizedProduct.price;
    }

    return product.price;
};
