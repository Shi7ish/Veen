import React, { useContext, useState, useEffect } from 'react';
import { ShopContext } from './../context/ShopContext';
import Title from './../components/Title';
import axios from 'axios';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import DesignApproval from '../components/DesignApproval';
import GroupPayment from '../components/GroupPayment';

const sizeCounts = (sheet) => {
  const counts = {};
  (sheet || []).forEach((e) => { counts[e.size] = (counts[e.size] || 0) + 1; });
  return Object.entries(counts).map(([size, n]) => `${size} × ${n}`).join(', ');
};

const Order = () => {
  const { currency, backendURL, token } = useContext(ShopContext);
  const [orderData, setOrderData] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadOrderData = async () => {
    if (!token) {
      return null;
    }
    setLoading(true);
    try {
      const response = await axios.post(
        backendURL + '/api/order/userorders',
        {},
        { headers: { token } }
      );
      if (response.data.success) {
        let allOrdersItem = [];
        response.data.orders.forEach((order) => {
          (order.items || []).forEach((item) => {
            allOrdersItem.push({
              ...item,
              status: order.status,
              payment: order.payment,
              paymentMethod: order.paymentMethod,
              isGroupOrder: Boolean(order.isGroup),
              advanceAmount: order.advanceAmount,
              balanceAmount: order.balanceAmount,
              advancePaid: order.advancePaid,
              balancePaid: order.balancePaid,
              date: order.date,
              orderId: order._id
            });
          });
        });
        setOrderData(allOrdersItem);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error("loadOrderData error:", error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrderData();
  }, [token]);

  return (
    <div className='border-t pt-16 min-h-[60vh]'>
      <div className='text-2xl mb-6'>
        <Title text1={'MY'} text2={'ORDERS'} />
      </div>

      {!token ? (
        <div className='text-center py-16 text-gray-500'>
          <p className='text-lg'>Please sign in to view your orders.</p>
          <Link
            to='/login'
            className='inline-block mt-4 px-6 py-2 bg-black text-white text-sm rounded'
          >
            Sign In
          </Link>
        </div>
      ) : loading ? (
        <div className='text-center py-16 text-gray-400'>Loading your orders...</div>
      ) : orderData.length === 0 ? (
        <div className='text-center py-16 text-gray-500 border rounded-lg bg-gray-50'>
          <p className='text-lg font-medium text-gray-700'>You haven't placed any orders yet.</p>
          <p className='text-xs text-gray-400 mt-1'>Explore our catalog across all categories and shop your favorites.</p>
          <Link
            to='/collection'
            className='inline-block mt-5 px-6 py-2.5 bg-black text-white text-sm font-medium rounded hover:bg-gray-800 transition'
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className='flex flex-col gap-4'>
          {orderData.map((item, index) => (
            <div
              key={index}
              className='py-4 border-t border-b text-gray-700 flex flex-col md:flex-row md:items-center md:justify-between gap-4'
            >
              <div className='flex items-start gap-6 text-sm'>
                <img
                  className='w-16 sm:w-20 aspect-square object-cover rounded border'
                  src={Array.isArray(item.image) ? item.image[0] : item.image}
                  alt={item.name}
                />
                <div>
                  <p className='sm:text-base font-semibold text-gray-900'>{item.name}</p>
                  <div className='flex flex-wrap items-center gap-3 mt-1.5 text-sm text-gray-700'>
                    <p className='font-bold'>{currency}{item.price}</p>
                    <p className='px-2 py-0.5 border text-xs rounded bg-gray-50'>Qty: {item.quantity}</p>
                    {item.sizeSheet ? (
                      <p className='px-2 py-0.5 border text-xs rounded bg-gray-50'>{sizeCounts(item.sizeSheet)}</p>
                    ) : (
                      <p className='px-2 py-0.5 border text-xs rounded bg-gray-50'>Size: {item.size}</p>
                    )}
                    {item.colour && (
                      <p className='px-2 py-0.5 border text-xs rounded bg-gray-50'>Colour: {item.colour}</p>
                    )}
                    {item.externalStore && (
                      <span className='text-[11px] px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded'>
                        Store: {item.externalStore}
                      </span>
                    )}
                  </div>
                  <p className='mt-2 text-xs text-gray-500'>
                    Date: <span className='text-gray-700 font-medium'>{new Date(item.date).toLocaleDateString()}</span>
                  </p>
                  {!item.isGroupOrder && (
                    <p className='text-xs text-gray-500'>
                      Payment: <span className='text-gray-700 font-medium'>{item.paymentMethod}</span> ({item.payment ? 'Paid' : 'Pending'})
                    </p>
                  )}
                  {item.isGroupOrder && <GroupPayment item={item} onPaid={loadOrderData} />}
                  {item.isCustom && <DesignApproval item={item} onChanged={loadOrderData} />}
                </div>
              </div>

              <div className='md:w-1/2 flex items-center justify-between gap-4'>
                <div className='flex items-center gap-2'>
                  <p className={`min-w-2.5 h-2.5 rounded-full ${item.status === 'Delivered' ? 'bg-emerald-500' : 'bg-amber-500'}`}></p>
                  <p className='text-sm md:text-base font-medium'>{item.status}</p>
                </div>
                <button
                  onClick={loadOrderData}
                  className='border border-gray-300 px-4 py-2 text-xs sm:text-sm font-medium rounded hover:bg-black hover:text-white transition'
                >
                  Refresh Status
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Order;
