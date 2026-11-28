import React, { useContext, useEffect, useState } from 'react';
import { ShopContext } from '../context/ShopContext';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';

const Verify = () => {
    const { navigate, token, setCartItems, backendURL, refreshCustomCart } = useContext(ShopContext);
    const [searchParams] = useSearchParams();
    const [statusMessage, setStatusMessage] = useState('Verifying your payment...');

    const success = searchParams.get('success');
    const orderId = searchParams.get('orderId');

    const verifyPayment = async () => {
        try {
            if (!token) {
                return null;
            }

            const response = await axios.post(
                backendURL + '/api/order/verifyStripe',
                { success, orderId },
                { headers: { token } }
            );

            if (response.data.success) {
                setStatusMessage('Payment verified successfully! Redirecting to orders...');
                setCartItems({});
                refreshCustomCart(token);
                if (response.data.manufacturingNotification === 'failed') {
                    toast.warn('Payment successful, but the manufacturing email could not be sent. Please contact the store.');
                } else {
                    toast.success('Payment Successful!');
                }
                setTimeout(() => navigate('/order'), 1200);
            } else {
                setStatusMessage('Payment was cancelled or unsuccessful. Redirecting to cart...');
                toast.warn('Payment not completed.');
                setTimeout(() => navigate('/cart'), 1500);
            }
        } catch (error) {
            console.error("verifyPayment error:", error);
            setStatusMessage('Error verifying payment.');
            toast.error(error.message);
            setTimeout(() => navigate('/cart'), 1500);
        }
    };

    useEffect(() => {
        verifyPayment();
    }, [token]);

    return (
        <div className='min-h-[50vh] flex flex-col items-center justify-center gap-4 text-center py-20'>
            <div className='w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin'></div>
            <p className='text-base font-medium text-gray-700'>{statusMessage}</p>
        </div>
    );
};

export default Verify;
