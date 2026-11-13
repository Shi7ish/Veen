import React, { useContext, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ShopContext } from "../context/ShopContext";
import { assets } from "../assets/assets";
import RelatedProducts from "../components/RelatedProducts";
import axios from "axios";
import CustomizeForm from "../components/CustomizeForm";

const Products = () => {
  const { productID } = useParams();
  const [productData, setProductData] = useState(false);
  const { products, currency, addToCart, backendURL, token, deliveryEstimate } = useContext(ShopContext);
  const [image, setImage] = useState("");
  const [size, setSize] = useState("");
  const [showCustomize, setShowCustomize] = useState(false);

  const fetchProductData = async () => {
    const item = products.find((p) => p._id === productID);
    if (item) {
      setProductData(item);
      setImage(item.image[0]);
      const parsedSizes = Array.isArray(item.sizes) ? item.sizes : ["Standard"];
      if (parsedSizes.length === 1) {
        setSize(parsedSizes[0]);
      } else {
        // Auto-select first in-stock variant if available
        const firstInStock = item.variants?.find((v) => v.available !== false);
        setSize(firstInStock ? firstInStock.size : parsedSizes[0] || "");
      }
    }
  };

  useEffect(() => {
    fetchProductData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productID, products]);

  // Real-time stock check from official website
  useEffect(() => {
    if (backendURL && productID) {
      axios
        .post(`${backendURL}/api/product/single`, { id: productID })
        .then((res) => {
          if (res.data?.success && res.data.product) {
            const listedProduct = products.find((product) => product._id === productID);
            setProductData(listedProduct
              ? { ...res.data.product, ...listedProduct, available: res.data.product.available, variants: res.data.product.variants }
              : res.data.product);
          }
        })
        .catch(() => {});
    }
  }, [productID, backendURL, products]);

  if (!productData) {
    return <div className="opacity-0"></div>;
  }

  // Variant availability
  const matchedVariant = productData.variants?.find((v) => v.size === size);
  const isSelectedVariantAvailable = matchedVariant
    ? matchedVariant.available !== false
    : productData.available !== false;
  const isProductAvailableOverall = productData.available !== false;

  return (
    <div className="border-t-2 pt-10 transition-opacity ease-in duration-500 opacity-100">
      {/*--------------- Product Data --------------- */}
      <div className="flex gap-12 sm:gap-12 flex-col sm:flex-row">
        {/*--------------- Product Images ---------------*/}
        <div className="flex-1 flex flex-col-reverse gap-3 sm:flex-row">
          <div className="flex sm:flex-col overflow-x-auto sm:overflow-y-scroll justify-between sm:w-[18.7%] w-full">
            {productData.image.map((item, index) => (
              <img
                onClick={() => setImage(item)}
                src={item}
                key={index}
                className="w-[24%] sm:w-full flex-shrink-0 cursor-pointer rounded border border-gray-100 hover:border-black transition"
                alt=""
              />
            ))}
          </div>
          <div className="w-full sm:w-[80%] relative">
            <img
              className={`w-full h-auto rounded ${
                !isProductAvailableOverall ? "opacity-75 grayscale-[20%]" : ""
              }`}
              src={image}
              alt={productData.name}
            />
            {!isProductAvailableOverall && (
              <span className="absolute top-4 left-4 bg-red-600 text-white font-bold text-xs uppercase px-3 py-1 rounded shadow">
                Out of Stock on Official Site
              </span>
            )}
          </div>
        </div>

        {/*--------------- Product Info ---------------*/}
        <div className="flex-1">
          {productData.externalStore && (
            <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              Live Product from {productData.externalStore}
            </p>
          )}

          <h1 className="font-medium text-xl sm:text-2xl mt-1 text-gray-900">
            {productData.name}
          </h1>

          {/* Stock Status Badge */}
          <div className="flex items-center gap-3 mt-2">
            {isProductAvailableOverall ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                In Stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                Out of Stock on Official Website
              </span>
            )}

            <div className="flex items-center gap-1 text-xs text-gray-500">
              <img src={assets.star_icon} alt="" className="w-3" />
              <img src={assets.star_icon} alt="" className="w-3" />
              <img src={assets.star_icon} alt="" className="w-3" />
              <img src={assets.star_icon} alt="" className="w-3" />
              <img src={assets.star_dull_icon} alt="" className="w-3" />
              <span className="pl-1">(122)</span>
            </div>
          </div>

          <p className="mt-3 text-2xl font-bold text-gray-900">
            {currency}{productData.price}
          </p>

          <p className="mt-4 text-gray-600 text-sm leading-relaxed md:w-4/5">
            {productData.description}
          </p>

          {/* Option / Variant Selector */}
          {(() => {
            const rawSizes = Array.isArray(productData.sizes)
              ? productData.sizes
              : typeof productData.sizes === "string"
              ? (() => {
                  try {
                    const parsed = JSON.parse(productData.sizes);
                    return Array.isArray(parsed) ? parsed : [parsed];
                  } catch {
                    return productData.sizes.split(",").map((s) => s.trim()).filter(Boolean);
                  }
                })()
              : ["Standard"];

            const isSingleDefault =
              rawSizes.length === 1 && /standard|default|one size/i.test(rawSizes[0]);

            if (isSingleDefault || productData.setType) {
              return null;
            }

            return (
              <div className="flex flex-col gap-2 my-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-800">
                    Select Option / Size :
                  </p>
                  {matchedVariant && matchedVariant.available === false && (
                    <span className="text-xs text-red-600 font-semibold">
                      This size is currently Out of Stock
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2.5 font-medium text-sm">
                  {rawSizes.map((item, index) => {
                    const vInfo = productData.variants?.find((v) => v.size === item);
                    const isVAvailable = vInfo ? vInfo.available !== false : true;
                    const isSelected = item === size;

                    return (
                      <button
                        type="button"
                        onClick={() => setSize(item)}
                        className={`border py-2 px-3.5 rounded text-xs sm:text-sm transition cursor-pointer relative ${
                          isSelected
                            ? isVAvailable
                              ? "bg-black text-white border-black font-semibold"
                              : "bg-red-50 text-red-700 border-red-400 font-semibold"
                            : isVAvailable
                            ? "bg-gray-100 hover:bg-gray-200 text-gray-800 border-gray-200"
                            : "bg-gray-50 text-gray-400 border-gray-200 line-through opacity-70"
                        }`}
                        key={index}
                      >
                        <span>{item}</span>
                        {!isVAvailable && (
                          <span className="block text-[9px] no-underline font-normal text-red-500">
                            Sold Out
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 mt-6">
            <button
              onClick={() => isSelectedVariantAvailable && addToCart(productData._id, size)}
              disabled={!isSelectedVariantAvailable}
              className={`px-8 py-3 text-sm font-semibold rounded transition shadow-sm ${
                isSelectedVariantAvailable
                  ? "bg-black hover:bg-gray-800 text-white cursor-pointer active:scale-95"
                  : "bg-gray-300 text-gray-500 cursor-not-allowed"
              }`}
            >
              {isSelectedVariantAvailable ? "ADD PLAIN TO CART" : "OUT OF STOCK"}
            </button>

            {productData.customizable && (
              <button
                type="button"
                onClick={() => setShowCustomize((v) => !v)}
                className="px-8 py-3 text-sm font-semibold rounded border border-black text-black hover:bg-gray-100 cursor-pointer active:scale-95 transition"
              >
                {showCustomize ? "CLOSE CUSTOMIZE" : "CUSTOMIZE THIS"}
              </button>
            )}

            {productData.externalUrl && (
              <a
                href={productData.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-gray-300 hover:border-black text-gray-800 px-6 py-3 text-sm font-medium hover:bg-gray-50 rounded flex items-center gap-1.5 transition"
              >
                <span>Check live on {productData.externalStore || "Official Site"}</span>
                <span className="text-xs">↗</span>
              </a>
            )}
          </div>

          {showCustomize && productData.customizable && (
            <CustomizeForm
              product={productData}
              size={size}
              backendURL={backendURL}
              currency={currency}
              token={token}
              onAdded={() => setShowCustomize(false)}
            />
          )}

          <hr className="mt-8 sm:w-4/5" />
          <div className="text-sm text-gray-500 mt-5 flex flex-col gap-1">
            <p>✓ 100% Original product directly synced from official store.</p>
            <p>✓ Estimated delivery in {deliveryEstimate}.</p>
            <p>✓ Official cart checkout redirect on payment.</p>
            <p>✓ Stock and pricing synced automatically.</p>
          </div>
        </div>
      </div>

      {/* --------------- Description and Review --------------- */}
      <div className="mt-20">
        <div className="flex">
          <b className="border px-5 py-3 text-sm">Description</b>
          <p className="border px-5 py-3 text-sm text-gray-500">Reviews (122)</p>
        </div>
        <div className="flex flex-col gap-4 border px-6 py-6 text-sm text-gray-600 bg-white">
          <p>{productData.description}</p>
        </div>
      </div>

      {/*--------------- Display related products ---------------*/}
      <RelatedProducts
        category={productData.category}
        subCategory={productData.subCategory}
      />
    </div>
  );
};

export default Products;
