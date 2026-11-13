import { createContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import axios from 'axios';

const normalizeProductPairs = (items) => {
  const customizedByName = new Map();
  const plainNames = new Set();

  items.forEach((product) => {
    if (product.name.endsWith(" Customized")) {
      customizedByName.set(product.name.slice(0, -" Customized".length), product);
    } else if (product.name.endsWith(" Plain")) {
      plainNames.add(product.name.slice(0, -" Plain".length));
    }
  });

  return items.reduce((normalized, product) => {
    if (product.name.endsWith(" Customized")) {
      const baseName = product.name.slice(0, -" Customized".length);
      if (plainNames.has(baseName)) return normalized;
      normalized.push({
        ...product,
        name: baseName,
        customizable: true,
        customPrice: product.customPrice ?? product.price
      });
      return normalized;
    }

    if (product.name.endsWith(" Plain")) {
      const baseName = product.name.slice(0, -" Plain".length);
      const customized = customizedByName.get(baseName);
      normalized.push({
        ...product,
        name: baseName,
        customizable: true,
        colors: customized?.colors ?? product.colors ?? [],
        sizeChart: customized?.sizeChart ?? product.sizeChart ?? "",
        setType: customized?.setType ?? product.setType ?? "",
        garment: customized?.garment ?? product.garment ?? "",
        legacyCustomIds: customized?._id ? [customized._id] : [],
        customPrice: product.customPrice ?? customized?.customPrice ?? customized?.price ?? product.price
      });
      return normalized;
    }

    normalized.push({
      ...product,
      customizable: true,
      customPrice: product.customPrice ?? product.price
    });
    return normalized;
  }, []);
};

// eslint-disable-next-line react-refresh/only-export-components
export const ShopContext = createContext();

const ShopContextProvider = (props) => {
  const currency = '₹';
  // Fees and the delivery estimate are set by the admin; these are used until they load
  const [settings, setSettings] = useState({ deliveryFee: 10, codFee: 49, deliveryEstimate: '8–10 days' });
  const delivery_fee = settings.deliveryFee;
  const cod_fee = settings.codFee;
  const deliveryEstimate = settings.deliveryEstimate;
  const backendURL = import.meta.env.VITE_BACKEND_URL;
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [cartItems, setCartItems] = useState({});
  const [products, setProducts] = useState([]);
  const [customCartItems, setCustomCartItems] = useState([]);
  const [token, setToken] = useState('');
  const navigate = useNavigate();

  const getCartCount = () => {
    let totalCount = 0;
    for (const items in cartItems) {
      for (const item in cartItems[items]) {
        try {
          if (cartItems[items][item] > 0) {
            totalCount += cartItems[items][item];
          }
        } catch {
          // ignore invalid numbers
        }
      }
    }
    customCartItems.forEach((item) => {
      totalCount += Number(item.quantity) || 0;
    });
    return totalCount;
  };

  const addToCart = async (itemID, size) => {
    const product = products.find((p) => p._id === itemID);
    let chosenSize = size;
    if (!chosenSize && product) {
      if (product.sizes && product.sizes.length === 1) {
        chosenSize = product.sizes[0];
      } else if (!product.sizes || product.sizes.length === 0) {
        chosenSize = "Standard";
      }
    }

    if (!chosenSize) {
      toast.error("Please select a product option / size");
      return;
    }

    let cartData = structuredClone(cartItems);

    if (cartData[itemID]) {
      if (cartData[itemID][chosenSize]) {
        cartData[itemID][chosenSize] += 1;
      } else {
        cartData[itemID][chosenSize] = 1;
      }
    } else {
      cartData[itemID] = {};
      cartData[itemID][chosenSize] = 1;
    }

    setCartItems(cartData);
    toast.success("Item added to cart");

    if (token) {
      try {
        await axios.post(
          backendURL + '/api/cart/add',
          { itemID, size: chosenSize },
          { headers: { token } }
        );
      } catch (error) {
        console.error("Cart sync error:", error);
      }
    }
  };

  const updateQuantity = async (itemID, size, quantity) => {
    let cartData = structuredClone(cartItems);

    if (Number(quantity) <= 0) {
      if (cartData[itemID]) {
        delete cartData[itemID][size];
        if (Object.keys(cartData[itemID]).length === 0) {
          delete cartData[itemID];
        }
      }
    } else {
      if (!cartData[itemID]) cartData[itemID] = {};
      cartData[itemID][size] = Number(quantity);
    }

    setCartItems(cartData);

    if (token) {
      try {
        await axios.post(
          backendURL + '/api/cart/update',
          { itemID, size, quantity: Number(quantity) },
          { headers: { token } }
        );
      } catch (error) {
        console.error("Update cart error:", error);
      }
    }
  };

  const getUserCart = async (userToken) => {
    try {
      const response = await axios.post(
        backendURL + '/api/cart/get',
        {},
        { headers: { token: userToken } }
      );
      if (response.data.success && response.data.cartData) {
        setCartItems(response.data.cartData);
      }
    } catch (error) {
      console.error("getUserCart error:", error);
    }
  };

  // ---- Customized items (separate cart list, saved per line on the server) ----
  const getCustomCart = async (userToken) => {
    try {
      const response = await axios.post(
        backendURL + '/api/custom/cart/get',
        {},
        { headers: { token: userToken } }
      );
      if (response.data.success) {
        setCustomCartItems(response.data.items || []);
      }
    } catch (error) {
      console.error("getCustomCart error:", error);
    }
  };

  const callCustomCart = async (path, payload, successToast) => {
    if (!token) {
      toast.error("Please log in to use customized items");
      return false;
    }
    try {
      const response = await axios.post(
        backendURL + '/api/custom/cart/' + path,
        payload,
        { headers: { token } }
      );
      if (response.data.success) {
        setCustomCartItems(response.data.items || []);
        if (successToast) toast.success(successToast);
        return true;
      }
      toast.error(response.data.message || "Could not update your cart");
      return false;
    } catch (error) {
      console.error("custom cart error:", error);
      toast.error(error.message);
      return false;
    }
  };

  const addCustomToCart = (customization) =>
    callCustomCart('add', customization, "Customized item added to cart");

  const updateCustomQuantity = (lineId, quantity) =>
    callCustomCart('update', { lineId, quantity: Number(quantity) });

  const removeCustomItem = (lineId) =>
    callCustomCart('remove', { lineId });

  const getProductData = async () => {
    try {
      const response = await axios.get(backendURL + '/api/product/list');
      if (response.data.success) {
        setProducts(normalizeProductPairs(response.data.products || []));
      }
    } catch (error) {
      console.error("getProductData error:", error);
    }
  };

  useEffect(() => {
    getProductData();
    axios.get(backendURL + '/api/settings')
      .then((response) => {
        if (response.data.success) setSettings(response.data.settings);
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (!token && savedToken) {
      setToken(savedToken);
      getUserCart(savedToken);
    }
  }, []);

  useEffect(() => {
    if (token) {
      getCustomCart(token);
    } else {
      setCustomCartItems([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const getCartAmount = () => {
    let totalAmount = 0;
    for (const items in cartItems) {
      let itemInfo = products.find((product) => product._id === items);
      if (!itemInfo) continue;

      for (const item in cartItems[items]) {
        try {
          if (cartItems[items][item] > 0) {
            totalAmount += itemInfo.price * cartItems[items][item];
          }
        } catch (error) {
          console.error("getCartAmount error:", error);
        }
      }
    }
    customCartItems.forEach((item) => {
      const itemInfo = products.find((product) =>
        product._id === item.productId || product.legacyCustomIds?.includes(item.productId)
      );
      if (itemInfo) {
        totalAmount += (itemInfo.customPrice ?? itemInfo.price) * (Number(item.quantity) || 0);
      }
    });
    return totalAmount;
  };

  const value = {
    products,
    currency,
    delivery_fee,
    cod_fee,
    deliveryEstimate,
    search,
    setSearch,
    showSearch,
    setShowSearch,
    cartItems,
    addToCart,
    getCartCount,
    updateQuantity,
    setCartItems,
    getCartAmount,
    navigate,
    backendURL,
    setToken,
    token,
    getProductData,
    customCartItems,
    refreshCustomCart: getCustomCart,
    addCustomToCart,
    updateCustomQuantity,
    removeCustomItem
  };

  return (
    <ShopContext.Provider value={value}>{props.children}</ShopContext.Provider>
  );
};

export default ShopContextProvider;
