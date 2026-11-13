import React from 'react'
import { assets } from '../assets/assets'
import { Link } from 'react-router-dom'

const Footer = () => {
  return (
    <div>
      <div className='flex flex-col sm:grid grid-cols-[3fr_1fr_1fr] gap-14 my-10 mt-40 text-sm'>
        <div>
            <img className='mb-5 w-32' src={assets.logo} alt="" />
            <p className='w-full md:w-2/3 text-gray-600'>
                Apparel and personalized designs made easy to explore, customize, and order.
            </p>
        </div>
        <div>
            <p className='text-xl font-medium mb-5'>EXPLORE</p>
            <ul className='flex flex-col gap-1 text-gray-600'>
                <li><Link to='/collection' className='hover:text-black'>Shop the collection</Link></li>
                <li><Link to='/group-order' className='hover:text-black'>Group orders</Link></li>
                <li><Link to='/about' className='hover:text-black'>About VEEN</Link></li>
            </ul>
        </div>
        <div>
            <p className='text-xl font-medium mb-5'>NEED HELP?</p>
            <ul className='flex flex-col gap-1 text-gray-600'>
                <li><Link to='/contact' className='hover:text-black'>Product and customization help</Link></li>
                <li><Link to='/order' className='hover:text-black'>Track your orders</Link></li>
            </ul>
        </div>
      </div>
      <div>
        <hr />
        <p className='py-5 text-sm text-center'>© {new Date().getFullYear()} VEEN. All rights reserved.</p>
      </div>
    </div>
  )
}

export default Footer
