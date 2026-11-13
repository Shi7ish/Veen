import React from 'react'
import Title from '../components/Title'
import { assets } from './../assets/assets';
import NewsLetterBox from './../components/NewsLetterBox';
import { Link } from 'react-router-dom';

const Content = () => {

  return (
    <div>

      <div className='text-center text-xl pt-10 border-t'>
        <Title text1={'CONTACT'} text2={'US'} />
      </div>
      <div className='my-10 flex flex-col justify-center md:flex-row gap-10 mb-28'>
        <img className='w-full md:max-w-[480px]' src={assets.contact_img} alt="" />
        <div className='flex flex-col justify-center items-start gap-6'>
          <p className='font-semibold text-xl text-gray-600'>Product and customization help</p>
          <p className='text-gray-500'>Open a product to check its sizes and options. Choose Customize This to share your design idea, text, or reference image.</p>
          <Link to='/collection' className='border border-black rounded-md px-8 py-4 text-sm hover:bg-black hover:text-white transition-all duration-500'>
            BROWSE PRODUCTS
          </Link>
          <p className='font-semibold text-xl text-gray-600'>Ordering for a group?</p>
          <p className='text-gray-500'>Start a group order and share a size sheet so each person can submit their size.</p>
          <Link to='/group-order' className='text-sm underline hover:text-gray-500'>
            VIEW GROUP ORDERS
          </Link>
        </div>
      </div>
      <NewsLetterBox />
    </div>
  )
}

export default Content
