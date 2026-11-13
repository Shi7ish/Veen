import React from 'react'
import { Link } from 'react-router-dom'

const NewsLetterBox = () => {
  return (
    <div className='text-center py-8'>
      <p className='font-medium text-gray-700 text-2xl'>Make it your own</p>
      <p className='text-gray-500 mt-3'>
        Browse the collection, then choose a plain product or share your idea through Customize This.
      </p>
      <Link to='/collection' className='inline-block bg-black text-white text-xs px-10 py-4 mt-6 hover:bg-gray-800 transition'>
        EXPLORE THE COLLECTION
      </Link>
    </div>
  )
}

export default NewsLetterBox
