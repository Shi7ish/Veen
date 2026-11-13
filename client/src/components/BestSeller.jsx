import React, { useContext, useEffect, useState } from 'react'
import { ShopContext } from '../context/ShopContext'
import Title from './Title'
import ProductItems from './ProductItems'

const BestSeller = () => {

    const {products} = useContext(ShopContext)
    const [BestSeller, setBestSeller] = useState([])
    const hasBestSellers = products.some((item) => item.bestseller)

    useEffect(()=>{
        const BestProducts = products.filter((item)=>item.bestseller)
        if (BestProducts.length > 0) {
          setBestSeller(BestProducts.slice(0,5))
        } else {
          setBestSeller(products.slice(0,5))
        }
    },[products])
    
  return (
    <div className='my-10'>
      <div className='text-center text-3xl py-8'>
        <Title text1={hasBestSellers ? 'BEST' : 'FEATURED'} text2={hasBestSellers ? 'SELLERS' : 'PRODUCTS'}/>
        <p className='w-3/4 m-auto text-xs sm:text-sm md:text-base text-gray-600'>
            Explore selected pieces from the VEEN collection and choose a ready-to-wear or personalized option.
        </p>
      </div>
      <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 gap-y-6'>
        {
          BestSeller.map((item, index)=>(
            <ProductItems key={index} id={item._id} image={item.image} name={item.name} price={item.price} available={item.available}/>
          ))
        }
      </div>
    </div>
  )
}

export default BestSeller
