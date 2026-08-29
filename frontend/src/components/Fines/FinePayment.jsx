import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { FiX, FiShield, FiLock, FiCheckCircle, FiCreditCard } from 'react-icons/fi';
import './FinePayment.css';

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const FinePayment = ({ fineData, onClose, onSuccess }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    setLoading(true);
    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        toast.error('Failed to load Razorpay SDK. Please check your internet connection.');
        setLoading(false);
        return;
      }

      // Step 1: Create order on backend
      const orderRes = await api.createFineOrder();
      if (!orderRes.success || !orderRes.data) {
        throw new Error(orderRes.message || 'Failed to initialize fine order');
      }

      const { orderId, amount, currency, key, fineId } = orderRes.data;

      // Step 2: Open Razorpay checkout
      const options = {
        key: key || 'rzp_test_TVKXaccbF6UWl4',
        amount: amount,
        currency: currency || 'INR',
        name: 'FoodBridge Platform',
        description: 'Community Policy Penalty Settlement',
        image: 'https://cdn-icons-png.flaticon.com/512/3757/3757912.png',
        order_id: orderId,
        handler: async (response) => {
          try {
            toast.loading('Verifying payment with gateway...', { id: 'verify-fine' });
            
            // Step 3: Verify signature on backend
            const verifyRes = await api.verifyFinePayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              fineId
            });

            toast.dismiss('verify-fine');
            if (verifyRes.success) {
              toast.success('🎉 Payment verified! Account unlocked successfully.');
              if (onSuccess) onSuccess();
            } else {
              toast.error(verifyRes.message || 'Payment verification failed');
            }
          } catch (verifyErr) {
            toast.dismiss('verify-fine');
            toast.error(verifyErr.message || 'Verification error');
          }
        },
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '+91 9876543210'
        },
        theme: {
          color: '#FF6B35'
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          }
        }
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.on('payment.failed', function (response) {
        toast.error(`Payment failed: ${response.error.description}`);
        setLoading(false);
      });
      paymentObject.open();
    } catch (err) {
      toast.error(err.message || 'Payment initialization error');
      setLoading(false);
    }
  };

  return (
    <div className="fine-payment-overlay" onClick={onClose}>
      <div className="fine-payment-card" onClick={(e) => e.stopPropagation()}>
        <button className="fine-modal-close" onClick={onClose}>
          <FiX />
        </button>

        <div className="fine-payment-header">
          <div className="fine-shield-icon">
            <FiShield />
          </div>
          <h3>Pay Policy Penalty</h3>
          <p>Instant account unlocking via secure Razorpay checkout</p>
        </div>

        <div className="fine-bill-details">
          <div className="bill-row">
            <span>Penalty Description:</span>
            <strong>{fineData?.lockReason || 'Community Compliance Fine'}</strong>
          </div>
          <div className="bill-row">
            <span>Account Role:</span>
            <strong style={{ textTransform: 'capitalize' }}>{user?.role}</strong>
          </div>
          <div className="bill-row">
            <span>Settlement Amount:</span>
            <strong className="fine-price-tag">₹{fineData?.fineAmount || 150}.00 INR</strong>
          </div>
          <div className="bill-row total-row">
            <span>Total to Pay:</span>
            <span className="total-amount">₹{fineData?.fineAmount || 150}</span>
          </div>
        </div>

        <div className="fine-security-notice">
          <FiLock /> Secure 256-Bit SSL Encrypted Razorpay Test Gateway. UPI, Cards & NetBanking accepted.
        </div>

        <div className="fine-payment-actions">
          <button 
            type="button" 
            className="btn-cancel-payment" 
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button 
            type="button" 
            className="btn-pay-now"
            onClick={handlePay}
            disabled={loading}
          >
            <FiCreditCard /> {loading ? 'Opening Gateway...' : `Pay ₹${fineData?.fineAmount || 150} & Unlock`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FinePayment;
