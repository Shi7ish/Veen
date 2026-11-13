import React, { useContext, useEffect, useState } from 'react';
import { ShopContext } from '../context/ShopContext';
import Title from '../components/Title';
import { assets } from '../assets/assets';
import CartTotal from '../components/CartTotal';
import { toast } from 'react-toastify';
import CustomCartItems from '../components/CustomCartItems';

const Cart = () => {
  const { products, currency, cartItems, updateQuantity, navigate, customCartItems } = useContext(ShopContext);
  const [cartData, setCartData] = useState([]);

  useEffect(() => {
    if (products.length > 0) {
      const tempData = [];
      for (const items in cartItems) {
        for (const item in cartItems[items]) {
          if (cartItems[items][item] > 0) {
            tempData.push({
              _id: items,
              size: item,
              quantity: cartItems[items][item]
            });
          }
        }
      }
      setCartData(tempData);
    }
  }, [cartItems, products]);

  // Group items by externalStore
  const storeGroups = {};
  cartData.forEach((item) => {
    const product = products.find((p) => p._id === item._id);
    if (!product) return;

    const store = product.externalStore || '';
    if (!storeGroups[store]) {
      storeGroups[store] = [];
    }

    // Resolve variant ID for the selected size
    let variantId = product.externalVariantId || '';
    let isAvailable = product.available !== false;

    if (product.variants && product.variants.length > 0) {
      const match = product.variants.find((v) => v.size === item.size);
      if (match) {
        if (match.variantId) variantId = match.variantId;
        if (match.available !== undefined) isAvailable = Boolean(match.available);
      }
    }

    storeGroups[store].push({
      ...item,
      product,
      variantId,
      isAvailable
    });
  });

  const externalStores = Object.keys(storeGroups).filter((s) => Boolean(s));
  const hasLocalStore = Boolean(storeGroups[''] && storeGroups[''].length > 0);

  const handleExternalCheckout = (storeDomain, items) => {
    const inStockItems = items.filter((i) => i.isAvailable !== false);
    const outOfStockItems = items.filter((i) => i.isAvailable === false);

    if (outOfStockItems.length > 0) {
      toast.warn(`${outOfStockItems.length} item(s) are currently out of stock on ${storeDomain} and will be skipped.`);
    }

    if (inStockItems.length === 0) {
      toast.error(`All selected items from ${storeDomain} are currently out of stock.`);
      return;
    }

    const validVariants = inStockItems.filter((i) => Boolean(i.variantId));

    if (validVariants.length > 0) {
      // Build Shopify Cart Permalink: /cart/{variantId}:{qty},{variantId}:{qty}
      const permalink = validVariants
        .map((i) => `${i.variantId}:${i.quantity}`)
        .join(',');
      const checkoutUrl = `https://${storeDomain}/cart/${permalink}`;
      toast.info(`Redirecting to ${storeDomain} checkout with your in-stock items...`);
      window.open(checkoutUrl, '_blank');
    } else if (inStockItems[0]?.product?.externalUrl) {
      toast.info(`Opening ${storeDomain} product page...`);
      window.open(inStockItems[0].product.externalUrl, '_blank');
    } else {
      navigate('/place-order');
    }
  };

  return (
    <div className="border-t pt-14">
      <div className="text-2xl mb-3">
        <Title text1={'YOUR'} text2={'CART'} />
      </div>

      <CustomCartItems />

      <div>
        {cartData.length === 0 ? (
          customCartItems.length === 0 && (
            <p className="text-gray-500 py-10 text-center">Your cart is currently empty.</p>
          )
        ) : (
          cartData.map((item, index) => {
            const productData = products.find((product) => product._id === item._id);
            if (!productData) return null;

            // Check variant availability
            const vMatch = productData.variants?.find((v) => v.size === item.size);
            const isAvailable = vMatch ? vMatch.available !== false : productData.available !== false;

            return (
              <div
                key={index}
                className="py-4 border-t border-b text-gray-700 grid grid-cols-[4fr_0.5fr_0.5fr] sm:grid-cols-[4fr_2fr_0.5fr] items-center gap-4"
              >
                <div className="flex items-start gap-6">
                  <div className="relative w-16 sm:w-20 aspect-square flex-shrink-0">
                    <img
                      className={`w-full h-full object-cover rounded ${
                        !isAvailable ? 'opacity-50 grayscale-[40%]' : ''
                      }`}
                      src={productData.image[0]}
                      alt={productData.name}
                    />
                    {!isAvailable && (
                      <span className="absolute inset-x-0 bottom-0 bg-red-600 text-white text-[9px] font-bold py-0.5 text-center uppercase">
                        Sold Out
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm sm:text-lg font-medium text-gray-900">{productData.name}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-2">
                      <p className="font-semibold text-gray-900">{currency}{productData.price}</p>
                      <p className="px-2.5 sm:px-3 sm:py-0.5 border bg-slate-50 text-xs rounded">{item.size}</p>
                      {productData.externalStore && (
                        <span className="text-[11px] px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-medium">
                          Store: {productData.externalStore}
                        </span>
                      )}
                      {!isAvailable && (
                        <span className="text-[11px] px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded font-bold">
                          Out of Stock on Official Site
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <input
                  onChange={(e) =>
                    e.target.value === '' || e.target.value === '0'
                      ? null
                      : updateQuantity(item._id, item.size, Number(e.target.value))
                  }
                  className="border max-w-10 sm:max-w-20 px-1 sm:px-2 py-1 text-center"
                  type="number"
                  min={1}
                  defaultValue={item.quantity}
                />
                <img
                  onClick={() => updateQuantity(item._id, item.size, 0)}
                  className="w-4 mr-4 sm:w-5 cursor-pointer opacity-70 hover:opacity-100"
                  src={assets.bin_icon}
                  alt=""
                />
              </div>
            );
          })
        )}
      </div>

      {(cartData.length > 0 || customCartItems.length > 0) && (
        <div className="flex justify-end my-16">
          <div className="w-full sm:w-[480px]">
            <CartTotal />

            {/* External Store Checkout Section */}
            {externalStores.length > 0 && (
              <div className="mt-8 flex flex-col gap-4">
                {externalStores.map((store) => {
                  const items = storeGroups[store];
                  const inStockItems = items.filter((i) => i.isAvailable !== false);
                  const hasOutOfStock = items.some((i) => i.isAvailable === false);
                  const storeTotal = items.reduce(
                    (sum, i) => sum + i.product.price * i.quantity,
                    0
                  );

                  return (
                    <div
                      key={store}
                      className="p-4 border-2 border-emerald-500/30 bg-emerald-50/50 rounded-lg flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs uppercase tracking-wider font-semibold text-emerald-800">
                          Checkout at {store}
                        </span>
                        <span className="text-sm font-bold text-gray-800">
                          {currency}{storeTotal}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">
                        {inStockItems.length} in-stock item(s) will be transferred directly to {store}'s checkout page.
                      </p>
                      {hasOutOfStock && (
                        <p className="text-xs text-red-600 font-medium">
                          Note: Out-of-stock items will be excluded from checkout.
                        </p>
                      )}
                      <button
                        onClick={() => handleExternalCheckout(store, items)}
                        disabled={inStockItems.length === 0}
                        className={`w-full font-medium py-3 px-4 rounded text-sm transition flex items-center justify-center gap-2 shadow-sm ${
                          inStockItems.length > 0
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        <span>
                          {inStockItems.length > 0
                            ? `PAY ON ${store.toUpperCase()}`
                            : 'ALL ITEMS OUT OF STOCK'}
                        </span>
                        {inStockItems.length > 0 && <span className="text-xs">↗</span>}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Standard / Local Checkout (if local products or fallback) */}
            {(hasLocalStore || externalStores.length === 0) && (
              <div className="w-full text-end mt-4">
                <button
                  onClick={() => navigate('/place-order')}
                  className="w-full bg-black hover:bg-gray-800 text-white text-sm py-3 px-8 rounded transition font-medium cursor-pointer"
                >
                  PROCEED TO STANDARD CHECKOUT
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
