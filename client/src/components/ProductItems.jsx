import React, { useContext } from 'react';
import { ShopContext } from '../context/ShopContext';
import { Link } from 'react-router-dom';

const ProductItems = ({ id, image, name, price, available = true }) => {
  const { currency } = useContext(ShopContext);

  const isAvailable = available !== false;

  return (
    <Link className="text-gray-700 cursor-pointer group flex flex-col justify-between" to={`/product/${id}`}>
      <div className="overflow-hidden relative rounded bg-gray-50 aspect-square flex items-center justify-center">
        <img
          className={`w-full h-full object-cover group-hover:scale-105 transition duration-300 ease-in-out ${
            !isAvailable ? 'opacity-60 grayscale-[35%]' : ''
          }`}
          src={image[0]}
          alt={name}
        />
        {!isAvailable && (
          <span className="absolute top-2 right-2 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider shadow-sm">
            Out of Stock
          </span>
        )}
      </div>
      <div>
        <p className="pt-3 pb-1 text-sm text-gray-800 line-clamp-2 leading-snug">{name}</p>
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-900">{currency}{price}</p>
          {!isAvailable && (
            <span className="text-[11px] text-red-500 font-medium">Out of Stock</span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductItems;
