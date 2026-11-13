import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Collection from './pages/Collection'
import Contact from './pages/Contact';
import Login from './pages/Login';
import Cart from './pages/Cart';
import Order from './pages/Order';
import Products from './pages/Products';
import PlaceOrder from './pages/PlaceOrder';
import About from './pages/About';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import SearchBar from './components/SearchBar'
import { ToastContainer } from "react-toastify";
import Verify from './pages/Verify';
import GroupOrders from './pages/GroupOrders';
import GroupOrderDetail from './pages/GroupOrderDetail';
import SizeSheet from './pages/SizeSheet';
const App = () => {
  return (
    <div className='px-4 sm:px-[5vw] md:px-[7vw] lg:px-[9vw]'>
      <ToastContainer />
      <Navbar />
      <SearchBar />
      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/collection' element={<Collection />} />
        <Route path='/cart' element={<Cart />} />
        <Route path='/contact' element={<Contact />} />
        <Route path='/login' element={<Login />} />
        <Route path='/order' element={<Order />} />
        <Route path='/verify' element={<Verify />} />
        <Route path='/about' element={<About />} />
        <Route path='/place-order' element={<PlaceOrder />} />
        <Route path='/product/:productID' element={<Products />} />
        <Route path='/group-order' element={<GroupOrders />} />
        <Route path='/group-order/:groupId' element={<GroupOrderDetail />} />
        <Route path='/size-sheet/:token' element={<SizeSheet />} />
      </Routes>
      <Footer />
    </div>
  )
}
export default App