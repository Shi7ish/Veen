import React, { useContext, useEffect, useMemo, useState } from "react";
import { ShopContext } from "../context/ShopContext";
import { assets } from "../assets/assets";
import Title from "../components/Title";
import ProductItems from "./../components/ProductItems";

const Collection = () => {
  const { products, search, showSearch } = useContext(ShopContext);
  const [showFilter, setShowFilter] = useState(false);
  const [filterProducts, setFilterProducts] = useState([]);
  const [category, setCategory] = useState([]);
  const [subCategory, setSubCategory] = useState([]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortType, setSortType] = useState("relevant");

  // Dynamically extract unique categories and their counts from products
  const categoryStats = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      if (p.category && typeof p.category === "string") {
        const cat = p.category.trim();
        map.set(cat, (map.get(cat) || 0) + 1);
      }
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);

  // Dynamically extract unique sub-categories / tags and their counts
  const subCategoryStats = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      if (
        p.subCategory &&
        typeof p.subCategory === "string" &&
        p.subCategory.trim().toLowerCase() !== (p.category || "").trim().toLowerCase()
      ) {
        const sub = p.subCategory.trim();
        map.set(sub, (map.get(sub) || 0) + 1);
      }
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);

  const toggleCategory = (e) => {
    const val = e.target.value;
    if (category.includes(val)) {
      setCategory((prev) => prev.filter((item) => item !== val));
    } else {
      setCategory((prev) => [...prev, val]);
    }
  };

  const toggleSubCategory = (e) => {
    const val = e.target.value;
    if (subCategory.includes(val)) {
      setSubCategory((prev) => prev.filter((item) => item !== val));
    } else {
      setSubCategory((prev) => [...prev, val]);
    }
  };

  const clearFilters = () => {
    setCategory([]);
    setSubCategory([]);
    setInStockOnly(false);
    setSortType("relevant");
  };

  const applyFilterAndSort = () => {
    let result = products.slice();

    // Search query filter (matches name, category, or subCategory)
    if (showSearch && search && search.trim() !== "") {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.category && item.category.toLowerCase().includes(q)) ||
          (item.subCategory && item.subCategory.toLowerCase().includes(q))
      );
    }

    // Category filter
    if (category.length > 0) {
      result = result.filter((item) => category.includes(item.category));
    }

    // Sub-category / tag filter
    if (subCategory.length > 0) {
      result = result.filter((item) => subCategory.includes(item.subCategory));
    }

    // In Stock Only filter
    if (inStockOnly) {
      result = result.filter((item) => item.available !== false);
    }

    // Sorting
    if (sortType === "low-high") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortType === "high-low") {
      result.sort((a, b) => b.price - a.price);
    }

    setFilterProducts(result);
  };

  useEffect(() => {
    applyFilterAndSort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, subCategory, inStockOnly, sortType, search, showSearch, products]);

  const activeFiltersCount = category.length + subCategory.length + (inStockOnly ? 1 : 0);

  return (
    <div className="flex flex-col sm:flex-row gap-1 sm:gap-10 pt-10 border-t">
      {/* Filter Options Side */}
      <div className="min-w-60">
        <div className="flex items-center justify-between my-2">
          <p
            onClick={() => setShowFilter(!showFilter)}
            className="text-xl flex items-center cursor-pointer gap-2 font-medium"
          >
            FILTERS
            {activeFiltersCount > 0 && (
              <span className="text-xs bg-black text-white px-2 py-0.5 rounded-full">
                {activeFiltersCount}
              </span>
            )}
            <img
              className={`h-3 sm:hidden ${showFilter ? "rotate-90" : ""} transition ease-linear`}
              src={assets.dropdown_icon}
              alt=""
            />
          </p>
          {activeFiltersCount > 0 && (
            <button
              onClick={clearFilters}
              className="text-xs text-red-600 hover:underline cursor-pointer font-medium"
            >
              Reset All
            </button>
          )}
        </div>

        {/* In-Stock Filter Toggle */}
        <div
          className={`border border-gray-300 p-3 mt-4 rounded-sm ${
            showFilter ? "" : "hidden"
          } sm:block bg-gray-50`}
        >
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="w-4 h-4 cursor-pointer accent-emerald-600"
            />
            <span className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              In Stock Only
            </span>
          </label>
        </div>

        {/* Dynamic Category Filter */}
        {categoryStats.length > 0 && (
          <div
            className={`border border-gray-300 pl-5 pr-3 py-3 mt-4 ${
              showFilter ? "" : "hidden"
            } sm:block`}
          >
            <p className="mb-3 text-sm font-semibold tracking-wide">CATEGORIES</p>
            <div className="flex flex-col gap-2 text-sm font-light text-gray-700 max-h-64 overflow-y-auto pr-2">
              {categoryStats.map(({ name, count }) => (
                <label key={name} className="flex items-center justify-between gap-2 cursor-pointer select-none py-0.5">
                  <div className="flex items-center gap-2">
                    <input
                      className="w-3.5 h-3.5 cursor-pointer accent-black"
                      type="checkbox"
                      value={name}
                      checked={category.includes(name)}
                      onChange={toggleCategory}
                    />
                    <span className="text-sm">{name}</span>
                  </div>
                  <span className="text-xs text-gray-400 font-mono">({count})</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Dynamic Sub-Category / Type Filter */}
        {subCategoryStats.length > 0 && (
          <div
            className={`border border-gray-300 pl-5 pr-3 py-3 my-5 ${
              showFilter ? "" : "hidden"
            } sm:block`}
          >
            <p className="mb-3 text-sm font-semibold tracking-wide">TYPE & TAGS</p>
            <div className="flex flex-col gap-2 text-sm font-light text-gray-700 max-h-64 overflow-y-auto pr-2">
              {subCategoryStats.map(({ name, count }) => (
                <label key={name} className="flex items-center justify-between gap-2 cursor-pointer select-none py-0.5">
                  <div className="flex items-center gap-2">
                    <input
                      className="w-3.5 h-3.5 cursor-pointer accent-black"
                      type="checkbox"
                      value={name}
                      checked={subCategory.includes(name)}
                      onChange={toggleSubCategory}
                    />
                    <span className="text-sm">{name}</span>
                  </div>
                  <span className="text-xs text-gray-400 font-mono">({count})</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Side: Product Grid */}
      <div className="flex-1">
        <div className="flex justify-between items-center text-base sm:text-2xl mb-4">
          <div className="flex items-baseline gap-2">
            <Title text1={"ALL"} text2={"PRODUCTS"} />
            <span className="text-xs sm:text-sm text-gray-500 font-normal">
              ({filterProducts.length} items)
            </span>
          </div>

          {/* Product Sort */}
          <select
            value={sortType}
            onChange={(e) => setSortType(e.target.value)}
            className="border-2 border-gray-300 text-sm px-2 py-1.5 rounded bg-white font-medium cursor-pointer"
          >
            <option value="relevant">Sort by: Relevant</option>
            <option value="low-high">Sort by: Low to High</option>
            <option value="high-low">Sort by: High to Low</option>
          </select>
        </div>

        {/* Empty state */}
        {filterProducts.length === 0 ? (
          <div className="text-center py-20 text-gray-400 border rounded-lg bg-gray-50/50 my-6">
            <p className="text-lg font-medium text-gray-600">No products match your current filters.</p>
            <p className="text-xs text-gray-400 mt-1">Try clearing some filters or searching with a different term.</p>
            <button
              onClick={clearFilters}
              className="mt-4 px-5 py-2 bg-black text-white text-sm rounded hover:bg-gray-800 transition cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          /* Map Products */
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 gap-y-6 mt-6">
            {filterProducts.map((item, index) => (
              <ProductItems
                key={item._id || index}
                id={item._id}
                image={item.image}
                name={item.name}
                price={item.price}
                available={item.available}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Collection;
