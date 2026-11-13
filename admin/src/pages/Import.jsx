import React, { useState } from 'react';
import axios from 'axios';
import { BackendURL } from '../App';
import { toast } from 'react-toastify';

const Import = ({ token }) => {
  const [storeUrl, setStoreUrl] = useState('');
  const [limit, setLimit] = useState(0); // 0 = all products
  const [replaceExisting, setReplaceExisting] = useState(true); // default true: wipe old products
  const [loadingShopify, setLoadingShopify] = useState(false);

  const [jsonInput, setJsonInput] = useState('');
  const [loadingJson, setLoadingJson] = useState(false);
  const [loadingSync, setLoadingSync] = useState(false);

  const handleSyncStock = async () => {
    setLoadingSync(true);
    try {
      const response = await axios.post(`${BackendURL}/api/import/sync-stock`);
      if (response.data.success) {
        toast.success(response.data.message);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoadingSync(false);
    }
  };

  const handleShopifyImport = async (e) => {
    e.preventDefault();
    if (!storeUrl.trim()) {
      toast.error('Please enter a store URL or domain');
      return;
    }

    setLoadingShopify(true);
    try {
      const response = await axios.post(`${BackendURL}/api/import/shopify`, {
        storeUrl: storeUrl.trim(),
        maxProducts: Number(limit),
        replaceExisting
      });

      if (response.data.success) {
        toast.success(response.data.message);
        setStoreUrl('');
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoadingShopify(false);
    }
  };

  const handleJsonImport = async (e) => {
    e.preventDefault();
    if (!jsonInput.trim()) {
      toast.error('Please paste a JSON array of products');
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonInput);
      if (!Array.isArray(parsed)) {
        toast.error('JSON must be an array of products');
        return;
      }
    } catch (err) {
      toast.error('Invalid JSON format: ' + err.message);
      return;
    }

    setLoadingJson(true);
    try {
      const response = await axios.post(`${BackendURL}/api/import/json`, {
        products: parsed,
        replaceExisting
      });

      if (response.data.success) {
        toast.success(response.data.message);
        setJsonInput('');
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoadingJson(false);
    }
  };

  const handleClear = async () => {
    if (!window.confirm('Are you sure you want to completely remove all products from the catalog?')) return;
    try {
      const response = await axios.post(`${BackendURL}/api/import/clear`);
      if (response.data.success) {
        toast.success(response.data.message);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset catalog to the default sample dataset?')) return;
    try {
      const response = await axios.post(`${BackendURL}/api/import/reset`);
      if (response.data.success) {
        toast.success(response.data.message);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const setSampleJson = () => {
    const sample = [
      {
        name: "Wireless Noise Cancelling Headphones",
        description: "Premium over-ear wireless headphones with active noise cancellation and 30-hour battery life.",
        price: 249,
        image: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800"],
        category: "Audio & Electronics",
        subCategory: "Headphones",
        sizes: ["Standard"],
        externalStore: "example-tech.com",
        externalUrl: "https://example-tech.com/products/wireless-headphones",
        externalVariantId: "9988776655",
        variants: [
          { size: "Midnight Black", variantId: "9988776655", price: 249 },
          { size: "Silver", variantId: "9988776656", price: 249 }
        ]
      }
    ];
    setJsonInput(JSON.stringify(sample, null, 2));
  };

  return (
    <div className="max-w-4xl flex flex-col gap-8 pb-16">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Universal Catalog & Dataset Importer</h1>
        <p className="text-sm text-gray-500 mt-1">
          Import complete catalogs from any external e-commerce store (across all categories: electronics, footwear, beauty, apparel, home, etc.). When customers checkout, their cart is transferred to the real store for payment.
        </p>
      </div>

      {/* Global Replace Checkbox */}
      <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 p-4 rounded text-sm text-amber-900">
        <input
          type="checkbox"
          id="replace"
          checked={replaceExisting}
          onChange={(e) => setReplaceExisting(e.target.checked)}
          className="w-4 h-4 cursor-pointer accent-black"
        />
        <label htmlFor="replace" className="cursor-pointer font-medium">
          Remove current products and replace with imported products (Recommended)
        </label>
      </div>

      {/* Section 1: Shopify Importer */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">1. Import from Any Remote Store (All Categories)</h2>
          <span className="text-xs font-semibold px-2.5 py-1 bg-green-100 text-green-700 rounded-full">Automated & Paged</span>
        </div>
        <p className="text-xs text-gray-500 mb-4">
          Any public store provides its catalog via <code>/products.json</code>. The importer will automatically paginate through pages, extract all categories, variants, high-res images, and build real cart checkout links.
        </p>

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-2 mb-4 text-xs">
          <span className="text-gray-500 font-medium">Quick store presets:</span>
          <button
            type="button"
            onClick={() => setStoreUrl('allbirds.com')}
            className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded border text-gray-700 cursor-pointer"
          >
            Footwear (allbirds.com)
          </button>
          <button
            type="button"
            onClick={() => setStoreUrl('colourpop.com')}
            className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded border text-gray-700 cursor-pointer"
          >
            Cosmetics & Beauty (colourpop.com)
          </button>
          <button
            type="button"
            onClick={() => setStoreUrl('gymshark.com')}
            className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded border text-gray-700 cursor-pointer"
          >
            Fitness & Apparel (gymshark.com)
          </button>
          <button
            type="button"
            onClick={() => setStoreUrl('kith.com')}
            className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded border text-gray-700 cursor-pointer"
          >
            Streetwear (kith.com)
          </button>
        </div>

        <form onSubmit={handleShopifyImport} className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="e.g. allbirds.com or https://store-name.myshopify.com"
              value={storeUrl}
              onChange={(e) => setStoreUrl(e.target.value)}
              className="flex-1 px-3 py-2 border rounded text-sm focus:outline-none focus:border-black"
              required
            />
            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-600 whitespace-nowrap">Fetch:</label>
              <select
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="px-3 py-2 border rounded text-sm bg-white"
              >
                <option value={0}>All Available</option>
                <option value={25}>Up to 25</option>
                <option value={50}>Up to 50</option>
                <option value={100}>Up to 100</option>
                <option value={250}>Up to 250</option>
                <option value={500}>Up to 500</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={loadingShopify}
              className="bg-black hover:bg-gray-800 text-white px-6 py-2 rounded text-sm font-medium transition disabled:bg-gray-400 cursor-pointer"
            >
              {loadingShopify ? 'Importing All Products...' : 'Fetch & Import'}
            </button>
          </div>
        </form>
      </div>

      {/* Section 2: Custom JSON Dataset */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">2. Import Custom JSON Dataset (Any Category)</h2>
          <button
            type="button"
            onClick={setSampleJson}
            className="text-xs text-blue-600 hover:underline cursor-pointer"
          >
            Load Sample Template (Electronics)
          </button>
        </div>
        <p className="text-xs text-gray-500 mb-4">
          Paste an array of product objects with custom categories (e.g. Electronics, Home, Shoes, Books), image URLs, and external checkout links.
        </p>

        <form onSubmit={handleJsonImport} className="flex flex-col gap-3">
          <textarea
            rows={6}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder="[ { &quot;name&quot;: &quot;...&quot;, &quot;category&quot;: &quot;Electronics&quot;, &quot;price&quot;: 250, &quot;externalUrl&quot;: &quot;...&quot; } ]"
            className="w-full font-mono text-xs p-3 border rounded focus:outline-none focus:border-black bg-gray-50"
          />
          <div className="text-end">
            <button
              type="submit"
              disabled={loadingJson}
              className="bg-black hover:bg-gray-800 text-white px-6 py-2 rounded text-sm font-medium transition disabled:bg-gray-400 cursor-pointer"
            >
              {loadingJson ? 'Importing JSON...' : 'Import Dataset'}
            </button>
          </div>
        </form>
      </div>

      {/* Section 3: Catalog Management Actions */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-gray-800 text-sm">Catalog Management</h3>
          <p className="text-xs text-gray-500">Remove all current products or reset to the original sample dataset.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSyncStock}
            disabled={loadingSync}
            className="border border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 px-4 py-2 rounded text-sm font-medium transition cursor-pointer"
          >
            {loadingSync ? 'Syncing...' : 'Sync Live Stock'}
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="border border-red-500 text-red-600 hover:bg-red-50 px-4 py-2 rounded text-sm font-medium transition cursor-pointer"
          >
            Remove All Products
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="border border-gray-400 text-gray-700 hover:bg-gray-100 px-4 py-2 rounded text-sm font-medium transition cursor-pointer"
          >
            Reset Default Demo
          </button>
        </div>
      </div>
    </div>
  );
};

export default Import;
