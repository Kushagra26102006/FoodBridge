import React, { useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { FiX, FiClock, FiMessageSquare } from 'react-icons/fi';
import './ClaimModal.css';

const ClaimModal = ({ donation, onClose, onClaimed }) => {
  const [estimatedTime, setEstimatedTime] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleClaim = async (e) => {
    e.preventDefault();
    
    if (!estimatedTime) {
      toast.error('Please set estimated pickup time');
      return;
    }

    setLoading(true);
    try {
      const res = await api.claimDonation({
        donationId: donation._id,
        estimatedPickupTime: new Date(estimatedTime).toISOString(),
        volunteerNotes: notes
      });
      
      toast.success('🎉 Donation claimed successfully! Arrange pickup soon.');
      onClaimed && onClaimed(donation._id);
      onClose();
    } catch (error) {
      toast.error(error.message || 'Failed to claim donation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="claim-modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <FiX />
        </button>

        <div className="modal-header">
          <span className="modal-emoji">🤝</span>
          <h3>Claim Donation</h3>
          <p>You're about to claim <strong>"{donation.title}"</strong></p>
        </div>

        <div className="claim-summary">
          <div className="summary-item">
            <span>📦 Servings:</span>
            <strong>{donation.servings}</strong>
          </div>
          <div className="summary-item">
            <span>📍 Pickup:</span>
            <strong>{donation.pickupAddress?.city}</strong>
          </div>
          <div className="summary-item">
            <span>👤 Donor:</span>
            <strong>{donation.donor?.name}</strong>
          </div>
        </div>

        <form onSubmit={handleClaim}>
          <div className="form-group">
            <label>
              <FiClock /> Estimated Pickup Time *
            </label>
            <input
              type="datetime-local"
              value={estimatedTime}
              onChange={(e) => setEstimatedTime(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              required
            />
          </div>

          <div className="form-group">
            <label>
              <FiMessageSquare /> Notes for Donor (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., I'll arrive in a blue car, please keep food ready..."
              rows={3}
            />
          </div>

          <button 
            type="submit" 
            className="btn-confirm-claim"
            disabled={loading}
          >
            {loading ? '⏳ Claiming...' : '✅ Confirm Claim & Arrange Pickup'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ClaimModal;