import React, { useContext, useState } from 'react';
import Title from '../components/Title';
import CartTotal from '../components/CartTotal';
import { assets } from '../assets/assets';
import { ShopContext } from '../context/ShopContext';
import axios from 'axios';
import { toast } from 'react-toastify';

const PlaceOrder = () => {
  const [method, setMethod] = useState('cod');
  const [acceptedNoReturn, setAcceptedNoReturn] = useState(false);
  const { navigate, backendURL, token, cartItems, setCartItems, getCartAmount, delivery_fee, cod_fee, deliveryEstimate, currency, products, customCartItems, refreshCustomCart } = useContext(ShopContext);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    street: '',
    city: '',
    state: '',
    zipcode: '',
    country: '',
    phone: ''
  });

  const onChangeHandler = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    setFormData((data) => ({ ...data, [name]: value }));
  };

  const initPay = (order) => {
    if (typeof window.Razorpay === 'undefined') {
      toast.error("Razorpay SDK is not loaded. Please select Cash on Delivery.");
      return;
    }
    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency,
      name: "Order Payment",
      description: "Order Payment",
      order_id: order.id,
      receipt: order.receipt,
      handler: async (response) => {
        try {
          const { data } = await axios.post(
            backendURL + '/api/order/verifyRazorpay',
            response,
            { headers: { token } }
          );
          if (data.success) {
            navigate('/order');
            setCartItems({});
            refreshCustomCart(token);
            if (data.manufacturingNotification === "failed") {
              toast.warn("Order placed, but the manufacturing email could not be sent. Please contact the store.");
            } else {
              toast.success("Order placed successfully!");
            }
          } else {
            toast.error(data.message || "Payment verification failed");
          }
        } catch (error) {
          console.error("Razorpay verify error:", error);
          toast.error(error.message);
        }
      }
    };
    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();

    if (!token) {
      toast.error("Please login to place an order");
      navigate('/login');
      return;
    }

    try {
      let orderItems = [];

      for (const items in cartItems) {
        for (const item in cartItems[items]) {
          if (cartItems[items][item] > 0) {
            const rawItem = products.find((product) => product._id === items);
            if (rawItem) {
              const itemInfo = structuredClone(rawItem);
              itemInfo.size = item;
              itemInfo.quantity = cartItems[items][item];
              orderItems.push(itemInfo);
            }
          }
        }
      }

      if (orderItems.length === 0 && customCartItems.length === 0) {
        toast.error("Your cart is empty.");
        return;
      }

      if (customCartItems.length > 0 && !acceptedNoReturn) {
        toast.error("Please confirm that customized items cannot be returned");
        return;
      }

      // The server works out the real prices and fees; these are only a hint
      let orderData = {
        address: formData,
        items: orderItems,
        acceptedNoReturn,
        amount: getCartAmount() + delivery_fee + (method === 'cod' ? cod_fee : 0)
      };

      switch (method) {
        case 'cod': {
          const response = await axios.post(
            backendURL + '/api/order/place',
            orderData,
            { headers: { token } }
          );
          if (response.data.success) {
            setCartItems({});
            refreshCustomCart(token);
            if (response.data.manufacturingNotification === "failed") {
              toast.warn("Order placed, but the manufacturing email could not be sent. Please contact the store.");
            } else {
              toast.success(response.data.message || "Order Placed Successfully!");
            }
            navigate('/order');
          } else {
            toast.error(response.data.message);
          }
          break;
        }

        case 'stripe': {
          const responseStripe = await axios.post(
            backendURL + '/api/order/stripe',
            orderData,
            { headers: { token } }
          );
          if (responseStripe.data.success) {
            const { session_url } = responseStripe.data;
            window.location.replace(session_url);
          } else {
            toast.error(responseStripe.data.message);
          }
          break;
        }

        case 'razorpay': {
          const responseRazorpay = await axios.post(
            backendURL + '/api/order/razorpay',
            orderData,
            { headers: { token } }
          );
          if (responseRazorpay.data.success) {
            initPay(responseRazorpay.data.order);
          } else {
            toast.error(responseRazorpay.data.message);
          }
          break;
        }

        default:
          break;
      }
    } catch (error) {
      console.error("Order submission error:", error);
      toast.error(error.message);
    }
  };

  return (
    <form
      onSubmit={onSubmitHandler}
      className='flex flex-col sm:flex-row justify-between gap-8 pt-5 sm:pt-14 min-h-[80vh] border-t'
    >
      {/* ------------ Left Side ------------ */}
      <div className='flex flex-col gap-4 sm:max-w-[480px] w-full'>
        <div className='text-xl sm:text-2xl my-3'>
          <Title text1={'DELIVERY'} text2={'INFORMATION'} />
        </div>
        <div className='flex gap-3'>
          <input
            required
            onChange={onChangeHandler}
            name='firstName'
            value={formData.firstName}
            className='border border-gray-300 rounded py-2 px-3.5 w-full text-sm'
            type='text'
            placeholder='First name'
          />
          <input
            required
            onChange={onChangeHandler}
            name='lastName'
            value={formData.lastName}
            className='border border-gray-300 rounded py-2 px-3.5 w-full text-sm'
            type='text'
            placeholder='Last name'
          />
        </div>
        <input
          required
          onChange={onChangeHandler}
          name='email'
          value={formData.email}
          className='border border-gray-300 rounded py-2 px-3.5 w-full text-sm'
          type='email'
          placeholder='Email address'
        />
        <input
          required
          onChange={onChangeHandler}
          name='street'
          value={formData.street}
          className='border border-gray-300 rounded py-2 px-3.5 w-full text-sm'
          type='text'
          placeholder='Street'
        />
        <div className='flex gap-3'>
          <input
            required
            onChange={onChangeHandler}
            name='city'
            value={formData.city}
            className='border border-gray-300 rounded py-2 px-3.5 w-full text-sm'
            type='text'
            placeholder='City'
          />
          <input
            required
            onChange={onChangeHandler}
            name='state'
            value={formData.state}
            className='border border-gray-300 rounded py-2 px-3.5 w-full text-sm'
            type='text'
            placeholder='State'
          />
        </div>
        <div className='flex gap-3'>
          <input
            required
            onChange={onChangeHandler}
            name='zipcode'
            value={formData.zipcode}
            className='border border-gray-300 rounded py-2 px-3.5 w-full text-sm'
            type='text'
            placeholder='Zipcode'
          />
          <input
            required
            onChange={onChangeHandler}
            name='country'
            value={formData.country}
            className='border border-gray-300 rounded py-2 px-3.5 w-full text-sm'
            type='text'
            placeholder='Country'
          />
        </div>
        <input
          required
          onChange={onChangeHandler}
          name='phone'
          value={formData.phone}
          className='border border-gray-300 rounded py-2 px-3.5 w-full text-sm'
          type='tel'
          placeholder='Phone'
        />
      </div>

      {/* ----------- Right Side ----------- */}
      <div className='mt-8 sm:w-[450px] w-full'>
        <div className='min-w-80'>
          <CartTotal withCodFee={method === 'cod'} />
          <p className='mt-3 text-sm text-gray-600'>Estimated delivery: <span className='font-medium text-gray-900'>{deliveryEstimate}</span></p>
        </div>

        <div className='mt-12'>
          <Title text1={'PAYMENT'} text2={'METHOD'} />
          {/* ----------- Payment Method Selection ----------- */}
          <div className='flex flex-col gap-3 mt-4'>
            <div
              onClick={() => setMethod('cod')}
              className={`flex items-center gap-3 border p-3 px-4 rounded cursor-pointer transition ${
                method === 'cod' ? 'border-black bg-gray-50' : 'border-gray-200'
              }`}
            >
              <span
                className={`min-w-3.5 h-3.5 border rounded-full ${
                  method === 'cod' ? 'bg-black border-black' : 'border-gray-400'
                }`}
              ></span>
              <p className='text-gray-800 text-sm font-medium'>CASH ON DELIVERY (extra {currency}{cod_fee} fee)</p>
            </div>

            <div
              onClick={() => setMethod('stripe')}
              className={`flex items-center gap-3 border p-3 px-4 rounded cursor-pointer transition ${
                method === 'stripe' ? 'border-black bg-gray-50' : 'border-gray-200'
              }`}
            >
              <span
                className={`min-w-3.5 h-3.5 border rounded-full ${
                  method === 'stripe' ? 'bg-black border-black' : 'border-gray-400'
                }`}
              ></span>
              <img className='h-5 mx-2' src={assets.stripe_logo} alt="Stripe" />
            </div>

            <div
              onClick={() => setMethod('razorpay')}
              className={`flex items-center gap-3 border p-3 px-4 rounded cursor-pointer transition ${
                method === 'razorpay' ? 'border-black bg-gray-50' : 'border-gray-200'
              }`}
            >
              <span
                className={`min-w-3.5 h-3.5 border rounded-full ${
                  method === 'razorpay' ? 'bg-black border-black' : 'border-gray-400'
                }`}
              ></span>
              <img className='h-5 mx-2' src={assets.razorpay_logo} alt="Razorpay" />
            </div>
          </div>

          {customCartItems.length > 0 && (
            <label className='flex items-start gap-2 mt-6 text-sm text-gray-700 cursor-pointer'>
              <input
                type='checkbox'
                checked={acceptedNoReturn}
                onChange={(e) => setAcceptedNoReturn(e.target.checked)}
                className='mt-1 accent-black'
              />
              <span>I understand that customized and personalized items are made for me and cannot be returned or exchanged.</span>
            </label>
          )}

          <div className='w-full text-end mt-8'>
            <button
              type='submit'
              className='w-full bg-black hover:bg-gray-800 text-white py-3.5 text-sm font-semibold rounded cursor-pointer transition shadow'
            >
              PLACE ORDER
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};

export default PlaceOrder;
