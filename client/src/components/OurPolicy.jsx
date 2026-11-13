import React from 'react'
import { assets } from '../assets/assets'

const OurPolicy = () => {
  return (
    <div className='flex flex-col sm:flex-row justify-around gap-12 sm:gap-2 text-center py-20 text-sx sm:text-sm md:text-base text-gray-700'>
      <div>
        <img className='m-auto w-12 mb-5' src={assets.exchange_icon} alt="" />
        <p className='font-semibold'>Personalized Designs</p>
        <p className='text-gray-400'>Share your text, idea, or reference image</p>
      </div>
      <div>
        <img className='m-auto w-12 mb-5' src={assets.quality_icon} alt="" />
        <p className='font-semibold'>Preview Before Printing</p>
        <p className='text-gray-400'>Review and approve your custom design first</p>
      </div>
      <div>
        <img className='m-auto w-12 mb-5' src={assets.support_img} alt="" />
        <p className='font-semibold'>Group Orders</p>
        <p className='text-gray-400'>Share a size sheet with your group</p>
      </div>
    </div>
  )
}

export default OurPolicy
