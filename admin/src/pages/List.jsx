import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { BackendURL, currency } from '../App';
import { toast } from 'react-toastify';

const List = ({ token }) => {
  const [list, setList] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(false);

  const fetchList = async () => {
    setLoading(true);
    try {
      const response = await axios.get(BackendURL + '/api/product/list');
      if (response.data.success) {
        setList(response.data.products || []);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error("fetchList error:", error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const removeProduct = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      const response = await axios.post(
        BackendURL + '/api/product/remove',
        { id },
        { headers: { token } }
      );
      if (response.data.success) {
        toast.success(response.data.message);
        setList((prev) => prev.filter((item) => item._id !== id));
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error("removeProduct error:", error);
      toast.error(error.message);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  // Unique categories for filter
  const categories = Array.from(new Set(list.map((p) => p.category).filter(Boolean))).sort();

  // Filtered list
  const filteredList = list.filter((item) => {
    const matchesSearch =
      search.trim() === '' ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.category && item.category.toLowerCase().includes(search.toLowerCase())) ||
      (item.externalStore && item.externalStore.toLowerCase().includes(search.toLowerCase()));

    const matchesCategory =
      selectedCategory === 'all' || item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className='flex flex-col gap-4 max-w-6xl'>
      <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3'>
        <div>
          <h2 className='text-xl font-bold text-gray-800'>Catalog Product List</h2>
          <p className='text-xs text-gray-500'>
            Showing {filteredList.length} of {list.length} total products in database.
          </p>
        </div>

        <button
          onClick={fetchList}
          disabled={loading}
          className='text-xs px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-100 transition'
        >
          {loading ? 'Refreshing...' : '↻ Refresh List'}
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className='flex flex-col sm:flex-row gap-3 bg-white p-3 border rounded shadow-sm'>
        <input
          type='text'
          placeholder='Search by product name, store, or tag...'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className='flex-1 border px-3 py-1.5 rounded text-sm focus:outline-none focus:border-black'
        />

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className='border px-3 py-1.5 rounded text-sm bg-white'
        >
          <option value='all'>All Categories ({list.length})</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat} ({list.filter((p) => p.category === cat).length})
            </option>
          ))}
        </select>
      </div>

      {/* Product Table */}
      <div className='flex flex-col gap-2'>
        <div className='hidden md:grid grid-cols-[0.8fr_3fr_1.5fr_1.2fr_1fr_0.6fr] items-center py-2 px-3 bg-gray-100 font-semibold text-xs text-gray-600 uppercase tracking-wider rounded'>
          <span>Image</span>
          <span>Product Name</span>
          <span>Category / Type</span>
          <span>Stock Status</span>
          <span>Price</span>
          <span className='text-center'>Action</span>
        </div>

        {loading ? (
          <p className='text-center py-12 text-gray-400'>Loading products...</p>
        ) : filteredList.length === 0 ? (
          <div className='text-center py-12 text-gray-400 border rounded bg-gray-50'>
            No products match your search.
          </div>
        ) : (
          filteredList.map((item) => {
            const isAvailable = item.available !== false;
            return (
              <div
                className='grid grid-cols-1 md:grid-cols-[0.8fr_3fr_1.5fr_1.2fr_1fr_0.6fr] items-center py-2.5 px-3 border rounded text-sm hover:bg-gray-50/70 transition bg-white'
                key={item._id}
              >
                <div className='flex items-center gap-3'>
                  <img
                    className='w-12 h-12 object-cover rounded border'
                    src={Array.isArray(item.image) ? item.image[0] : item.image}
                    alt={item.name}
                  />
                </div>

                <div>
                  <p className='font-medium text-gray-900'>{item.name}</p>
                  <div className='flex items-center gap-2 text-xs text-gray-500 mt-0.5'>
                    {item.externalStore ? (
                      <span className='text-emerald-700 font-mono'>
                        {item.externalStore}
                      </span>
                    ) : (
                      <span className='text-gray-400'>Direct / Manual</span>
                    )}
                    {item.variants && item.variants.length > 0 && (
                      <span>• {item.variants.length} variant(s)</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className='inline-block px-2 py-0.5 bg-gray-100 rounded text-xs text-gray-700 font-medium'>
                    {item.category}
                  </span>
                  {item.subCategory && item.subCategory !== item.category && (
                    <span className='text-xs text-gray-400 ml-1.5'>
                      / {item.subCategory}
                    </span>
                  )}
                </div>

                <div>
                  {isAvailable ? (
                    <span className='inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200'>
                      <span className='w-1.5 h-1.5 rounded-full bg-emerald-500'></span>
                      In Stock
                    </span>
                  ) : (
                    <span className='inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200'>
                      <span className='w-1.5 h-1.5 rounded-full bg-red-500'></span>
                      Out of Stock
                    </span>
                  )}
                </div>

                <div className='font-semibold text-gray-900'>
                  {currency}{item.price}
                </div>

                <div className='text-right md:text-center'>
                  <button
                    onClick={() => removeProduct(item._id, item.name)}
                    className='px-2.5 py-1 text-red-600 hover:bg-red-50 rounded border border-red-200 text-xs font-medium cursor-pointer transition'
                    title='Delete product'
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default List;
