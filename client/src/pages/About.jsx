import React from 'react'
import Title from './../components/Title';
import { assets } from './../assets/assets';
import NewsLetterBox from './../components/NewsLetterBox';

const About = () => {
  return (
    <div>
      
      <div className='text-2xl text-center pt-8 border-t'>
        <Title text1={'ABOUT'} text2={'US'}/>
      </div>
      
      <div className='my-10 flex flex-col md:flex-row gap-16'>
        <img className='w-full md:max-w-[450px]' src={assets.about_img} alt="" />
        <div className='flex flex-col justify-center gap-6 md:w-2/4 text-gray-600'>
          <p>VEEN brings together everyday apparel and products you can personalize with your own text, ideas, or reference images.</p>
          <p>Choose a product and size, add it to your cart as-is, or use Customize This to share the details for a personalized design.</p>
          <b className='text-gray-800'>Our Mission</b>
          <p>We make it straightforward to find an item that suits you, request a custom design, and review its preview before printing begins.</p>
        </div>
      </div>

      <div className='text-xl py-4'>
        <Title text1={'WHY'} text2={'CHOOSE US'} />
      </div>

      <div className='flex flex-col md:flex-row text-sm mb-20 gap-2'>
        <div className='border px-10 md:px-16 py-8 sm:py-20 flex flex-col gap-5'>
          <b>Quality Assurance : </b>
          <p className=' text-gray-600'>Choose your size and available options on the product page. For a custom design, you can review a preview and approve it before printing.</p>
        </div>
        <div className='border px-10 md:px-16 py-8 sm:py-20 flex flex-col gap-5'>
          <b>Convenience : </b>
          <p className=' text-gray-600'>Browse the collection, add a product to your cart, and manage your order from your account. Customization is available from the product page.</p>
        </div>
        <div className='border px-10 md:px-16 py-8 sm:py-20 flex flex-col gap-5'>
          <b>Exceptional Customer Service : </b>
          <p className=' text-gray-600'>Need help with a product or design? Visit Contact for guidance, or start a group order to collect sizes from your group.</p>
        </div>
      </div>  
      <NewsLetterBox />  

    </div>
  )
}

export default About
