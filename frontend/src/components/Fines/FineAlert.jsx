import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import FinePayment from './FinePayment';
import { FiAlertOctagon, FiCreditCard, FiLock, FiInfo } from 'react-icons/fi';
import './FineAlert.css';

const FineAlert = ({ onUnlocked }) => {
  const { user } = useAuth();
  const [fineData, setFineData] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    if (user) {
      checkFines();
    }
  }, [user]);

  const checkFines = async () => {
    try {
      const res = await api.getFineStatus();
      if (res.success && res.data && (res.data.isLocked || res.data.hasPendingFine)) {
        setFineData(res.data);
      } else {
        setFineData(null);
      }
    } catch (err) {
      console.error('Error checking fines:', err);
    }
  };

  if (!fineData || (!fineData.isLocked && !fineData.hasPendingFine)) {
    return null;
  }

  return (
    <>
      <div className="fine-alert-banner">
        <div className="fine-alert-icon">
          <FiAlertOctagon />
        </div>
        <div className="fine-alert-content">
          <h4>
            <FiLock /> Action Required: Account Locked (₹{fineData.fineAmount || 150} Pending Penalty)
          </h4>
          <p>
            {fineData.lockReason || 
              (user?.role === 'ngo' || user?.role === 'volunteer' 
                ? 'Your account has been locked due to repeated no-show reports on food bookings.' 
                : 'Your account has been locked due to bad food quality reports from community organizations.')}
          </p>
          <div className="fine-meta-note">
            <FiInfo /> Once paid via Razorpay, your account will be immediately unlocked to resume operations.
          </div>
        </div>
        <div className="fine-alert-actions">
          <button 
            className="btn-pay-fine"
            onClick={() => setShowPaymentModal(true)}
          >
            <FiCreditCard /> Pay ₹{fineData.fineAmount || 150} Fine
          </button>
        </div>
      </div>

      {showPaymentModal && (
        <FinePayment
          fineData={fineData}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={() => {
            setShowPaymentModal(false);
            setFineData(null);
            if (onUnlocked) onUnlocked();
            window.location.reload();
          }}
        />
      )}
    </>
  );
};

export default FineAlert;
