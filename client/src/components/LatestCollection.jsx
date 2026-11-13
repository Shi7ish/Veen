import React, { useContext, useEffect } from 'react'
import { ShopContext } from '../context/ShopContext';
import Title from './Title';
import { useState } from 'react';
import ProductItems from './ProductItems.jsx';

const LatestCollection = () => {

    const {products} = useContext(ShopContext)
    const [latestProducts,setLatestProducts] = useState([])

    useEffect(() => {
      setLatestProducts(products.slice(0,10))
    },[products])
    
  return (
    <div className='my-10'>
      <div className='text-center py-8 text-3xl'>
        <Title text1={'LATEST'} text2={'COLLECTION'}/>
        <p className='w-full text-xs sm:text-sm md:text-base text-gray-600'>
          Explore apparel for everyday wear, with options to personalize your pick.
        </p>
      </div>
      {/* Rendering Products */}
      <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 gap-y-6'>
        {
          latestProducts.map((item, index)=>(
            <ProductItems key={index} id={item._id} image={item.image} name={item.name} price={item.price} available={item.available}/>
          ))  
        }
      </div>
    </div>
  )
}

export default LatestCollection
