import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { BackendURL, currency } from '../App';

// Store-wide checkout settings: delivery fee, cash-on-delivery fee, delivery estimate.
const Settings = ({ token }) => {
  const [form, setForm] = useState({ deliveryFee: '', codFee: '', deliveryEstimate: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    axios
      .get(BackendURL + '/api/settings')
      .then((res) => {
        if (res.data.success) {
          const s = res.data.settings;
          setForm({ deliveryFee: String(s.deliveryFee), codFee: String(s.codFee), deliveryEstimate: s.deliveryEstimate });
        } else {
          toast.error(res.data.message);
        }
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const res = await axios.post(BackendURL + '/api/settings/update', form, { headers: { token } });
      if (res.data.success) {
        const s = res.data.settings;
        setForm({ deliveryFee: String(s.deliveryFee), codFee: String(s.codFee), deliveryEstimate: s.deliveryEstimate });
        toast.success(res.data.message);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full max-w-xs px-3 py-2 border rounded bg-white text-gray-900 focus:outline-none focus:border-black';

  return (
    <div className='max-w-xl'>
      <h2 className='text-xl font-bold text-gray-800'>Checkout settings</h2>
      <p className='text-xs text-gray-500 mb-5'>These apply to every new order. Orders already placed keep the fees they were charged.</p>
      {loading ? (
        <p className='text-gray-400'>Loading...</p>
      ) : (
        <form onSubmit={save} className='flex flex-col gap-4 bg-white border rounded-lg p-5'>
          <label className='flex flex-col gap-1 text-sm'>
            <span className='font-medium text-gray-800'>Delivery fee ({currency})</span>
            <input name='deliveryFee' type='number' min='0' step='0.01' value={form.deliveryFee} onChange={change} className={input} required />
            <span className='text-xs text-gray-500'>Charged on every order. Enter 0 for free delivery.</span>
          </label>
          <label className='flex flex-col gap-1 text-sm'>
            <span className='font-medium text-gray-800'>Cash on delivery fee ({currency})</span>
            <input name='codFee' type='number' min='0' step='0.01' value={form.codFee} onChange={change} className={input} required />
            <span className='text-xs text-gray-500'>Added only when the customer chooses cash on delivery.</span>
          </label>
          <label className='flex flex-col gap-1 text-sm'>
            <span className='font-medium text-gray-800'>Delivery estimate</span>
            <input name='deliveryEstimate' type='text' maxLength={30} value={form.deliveryEstimate} onChange={change} className={input} required />
            <span className='text-xs text-gray-500'>Shown to customers as "Estimated delivery in ...", for example 8–10 days.</span>
          </label>
          <button
            type='submit'
            disabled={saving}
            className='self-start px-6 py-2.5 rounded bg-black text-white font-medium hover:bg-gray-800 disabled:bg-gray-400 cursor-pointer'
          >
            {saving ? 'Saving...' : 'Save settings'}
          </button>
        </form>
      )}
    </div>
  );
};

export default Settings;
