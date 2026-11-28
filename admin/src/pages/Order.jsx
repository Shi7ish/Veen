import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BackendURL, currency } from '../App';
import { toast } from 'react-toastify';
import { assets } from '../assets/assets';
import DesignPanel from '../components/DesignPanel';
import { DESIGN_LABELS } from '../designLabels';

const FILTERS = [
  { key: 'all', label: 'All orders', match: () => true },
  { key: 'custom', label: 'Custom orders', match: (o) => o.hasCustom },
  { key: 'needs_action', label: 'Needs your action', match: (o) => (o.designStatus === 'pending_preview' || o.designStatus === 'changes_requested') && (!o.isGroup || o.advancePaid) },
  { key: 'waiting', label: 'Waiting for customer', match: (o) => o.designStatus === 'preview_sent' },
  { key: 'approved', label: 'Design approved', match: (o) => o.hasCustom && o.designStatus === 'approved' },
  { key: 'group', label: 'Group orders', match: (o) => o.isGroup },
  { key: 'balance', label: 'Balance pending', match: (o) => o.isGroup && o.advancePaid && !o.balancePaid }
];

const Order = ({ token }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');

  const fetchAllOrders = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await axios.post(
        BackendURL + '/api/order/list',
        {},
        { headers: { token } }
      );
      if (response.data.success) {
        setOrders(response.data.orders || []);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error("fetchAllOrders error:", error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllOrders();
  }, [token]);

  const statusHandler = async (event, orderId) => {
    const newStatus = event.target.value;
    try {
      const response = await axios.post(
        BackendURL + '/api/order/status',
        { orderId, status: newStatus },
        { headers: { token } }
      );
      if (response.data.success) {
        toast.success(response.data.message);
        await fetchAllOrders();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error("statusHandler error:", error);
      toast.error(error.message);
    }
  };

  const retryManufacturingEmail = async (orderId) => {
    try {
      const response = await axios.post(
        BackendURL + '/api/order/manufacturing/retry',
        { orderId },
        { headers: { token } }
      );
      if (response.data.success) {
        toast.success(response.data.message);
      } else {
        toast.error(response.data.message);
      }
      await fetchAllOrders();
    } catch (error) {
      console.error("retryManufacturingEmail error:", error);
      toast.error(error.message);
    }
  };

  const activeFilter = FILTERS.find((f) => f.key === filter) || FILTERS[0];
  const visibleOrders = orders.filter(activeFilter.match);

  return (
    <div className='max-w-6xl'>
      <div className='flex items-center justify-between mb-4'>
        <div>
          <h2 className='text-xl font-bold text-gray-800'>Customer Orders</h2>
          <p className='text-xs text-gray-500'>
            Manage and update order fulfillment status.
          </p>
        </div>
        <button
          onClick={fetchAllOrders}
          disabled={loading}
          className='text-xs px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-100 transition'
        >
          {loading ? 'Refreshing...' : '↻ Refresh Orders'}
        </button>
      </div>

      <div className='flex flex-wrap gap-2 mb-4'>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type='button'
            onClick={() => setFilter(f.key)}
            className={`text-xs px-3 py-1.5 rounded border transition cursor-pointer ${
              filter === f.key ? 'bg-black text-white border-black' : 'bg-white border-gray-300 hover:bg-gray-100'
            }`}
          >
            {f.label} ({orders.filter(f.match).length})
          </button>
        ))}
      </div>

      {loading ? (
        <p className='text-center py-12 text-gray-400'>Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className='text-center py-12 text-gray-400 border rounded bg-gray-50'>
          No orders have been placed yet.
        </div>
      ) : (
        <div className='flex flex-col gap-3'>
          {visibleOrders.length === 0 && (
            <div className='text-center py-12 text-gray-400 border rounded bg-gray-50'>
              No orders match this filter.
            </div>
          )}
          {visibleOrders.map((order, index) => {
            const addr = order.address || {};
            const customerName = `${addr.firstName || ''} ${addr.lastName || ''}`.trim() || 'Customer';
            const waitingAdvance = order.isGroup && !order.advancePaid;
            const designLocked = order.hasCustom && order.designStatus !== 'approved';
            const locked = waitingAdvance || designLocked;
            const dispatchLocked = locked || (order.isGroup && !order.balancePaid);
            const lockNote = waitingAdvance
              ? 'Locked until the 50% advance is paid'
              : designLocked
                ? 'Locked until every design is approved'
                : 'Shipping is locked until the balance is paid';

            return (
              <div
                className='grid grid-cols-1 sm:grid-cols-[0.5fr_2fr_1fr] lg:grid-cols-[0.5fr_2fr_1fr_1fr_1fr] gap-4 items-start border border-gray-200 p-5 rounded-lg bg-white shadow-sm text-xs sm:text-sm text-gray-700'
                key={order._id || index}
              >
                <img className='w-12 h-12 object-contain' src={assets.parcel_icon} alt="Order" />

                <div>
                  <div className='space-y-0.5'>
                    {(order.items || []).map((item, idx) => (
                      <p className='font-medium text-gray-900' key={idx}>
                        {item.name} <span className='text-gray-500'>x {item.quantity}</span>{' '}
                        {!item.isGroup && (
                          <span className='px-1.5 py-0.5 border text-[11px] rounded bg-gray-50 font-normal'>
                            {item.size}
                          </span>
                        )}
                        {item.isCustom && (
                          <>
                            {' '}
                            <span className='px-1.5 py-0.5 border text-[11px] rounded bg-gray-50 font-normal'>
                              {item.colour}
                            </span>{' '}
                            <span className='px-1.5 py-0.5 border text-[11px] rounded bg-violet-50 text-violet-700 border-violet-200 font-normal'>
                              Custom
                            </span>
                          </>
                        )}
                      </p>
                    ))}
                  </div>

                  <p className='mt-3 mb-1 font-semibold text-gray-900'>{customerName}</p>
                  <p className='text-gray-600'>{addr.street || ''}</p>
                  <p className='text-gray-600'>
                    {[addr.city, addr.state, addr.country, addr.zipcode].filter(Boolean).join(', ')}
                  </p>
                  {addr.phone && <p className='text-gray-500 mt-1'>Phone: {addr.phone}</p>}
                </div>

                <div>
                  <p className='font-medium'>Total Items: {order.items?.length || 0}</p>
                  {order.hasCustom && DESIGN_LABELS[order.designStatus] && (
                    <p className='mt-1.5'>
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-medium ${DESIGN_LABELS[order.designStatus].tone}`}>
                        Design: {DESIGN_LABELS[order.designStatus].text}
                      </span>
                    </p>
                  )}
                  <p className='mt-2'>Method: <span className='font-medium'>{order.paymentMethod}</span></p>
                  {order.isGroup ? (
                    <div className='mt-0.5 space-y-0.5'>
                      <p>
                        Advance ({currency}{order.advanceAmount}):{' '}
                        <span className={`font-semibold ${order.advancePaid ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {order.advancePaid ? 'Paid' : 'Pending'}
                        </span>
                      </p>
                      <p>
                        Balance ({currency}{order.balanceAmount}):{' '}
                        <span className={`font-semibold ${order.balancePaid ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {order.balancePaid ? 'Paid' : 'Pending'}
                        </span>
                      </p>
                    </div>
                  ) : (
                    <p className='mt-0.5'>
                      Payment:{' '}
                      <span className={`font-semibold ${order.payment ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {order.payment ? 'Paid' : 'Pending'}
                      </span>
                    </p>
                  )}
                  <p className='mt-2'>
                    Manufacturing email:{' '}
                    <span className={`font-semibold ${
                      order.manufacturingStatus === 'sent' ? 'text-emerald-600' :
                      order.manufacturingStatus === 'failed' ? 'text-red-600' :
                      order.manufacturingStatus === 'sending' ? 'text-blue-600' : 'text-amber-600'
                    }`}>
                      {order.manufacturingStatus || 'pending'}
                    </span>
                  </p>
                  {order.manufacturingStatus === 'failed' && (
                    <button
                      type='button'
                      onClick={() => retryManufacturingEmail(order._id)}
                      className='mt-1 text-xs text-blue-700 underline cursor-pointer'
                    >
                      Retry email
                    </button>
                  )}
                  <p className='text-xs text-gray-400 mt-2'>
                    {new Date(order.date).toLocaleDateString()} at{' '}
                    {new Date(order.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>

                <div>
                  <p className='text-xs text-gray-400'>Order Total</p>
                  <p className='text-lg font-bold text-gray-900'>{currency}{order.amount}</p>
                </div>

                <div>
                  <label className='block text-[11px] text-gray-400 mb-1 uppercase font-medium'>
                    Status
                  </label>
                  <select
                    onChange={(event) => statusHandler(event, order._id)}
                    value={order.status}
                    className='w-full p-2 border rounded font-semibold text-xs bg-white focus:outline-none focus:border-black cursor-pointer'
                  >
                    <option value="Order Placed">Order Placed</option>
                    <option value="Packing" disabled={locked}>Packing</option>
                    <option value="Shipped" disabled={dispatchLocked}>Shipped</option>
                    <option value="Out for delivery" disabled={dispatchLocked}>Out for delivery</option>
                    <option value="Delivered" disabled={dispatchLocked}>Delivered</option>
                  </select>
                  {dispatchLocked && order.status !== 'Delivered' && (
                    <p className='text-[11px] text-amber-700 mt-1'>{lockNote}</p>
                  )}
                </div>

                {(order.items || []).some((item) => item.isCustom) && (
                  <div className='col-span-full border-t pt-4 flex flex-col gap-3'>
                    <p className='text-xs font-semibold uppercase text-gray-500'>Customized designs</p>
                    {order.items.filter((item) => item.isCustom).map((item) => (
                      <DesignPanel
                        key={item.lineId}
                        orderId={order._id}
                        item={item}
                        canPreview={!order.isGroup || order.advancePaid}
                        token={token}
                        onUpdated={fetchAllOrders}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Order;
