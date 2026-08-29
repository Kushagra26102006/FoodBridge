import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { FiStar, FiX, FiAlertTriangle, FiCheck } from 'react-icons/fi';
import './FeedbackForm.css';

const FeedbackForm = ({ donation, onClose, onSubmitted }) => {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isComplaint, setIsComplaint] = useState(false);
  const [loading, setLoading] = useState(false);

  const isDonorOrHotel = user?.role === 'donor' || user?.role === 'restaurant';
  const complaintLabel = isDonorOrHotel 
    ? 'Report no-show (Recipient / NGO did not arrive for pickup)'
    : 'Report bad food quality (Food spoiled, unhygienic, or unsafe)';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) {
      toast.error('Please select a star rating');
      return;
    }

    setLoading(true);
    try {
      const res = await api.createFeedback({
        donationId: donation._id,
        rating,
        comment,
        isComplaint
      });
      toast.success(res.message || '🎉 Feedback submitted successfully!');
      if (onSubmitted) onSubmitted(res.data?.feedback);
      if (onClose) onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to submit feedback');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="feedback-modal-overlay" onClick={onClose}>
      <div className="feedback-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="feedback-modal-header">
          <div>
            <h3>Rate Your Experience</h3>
            <p>Order: <strong>"{donation?.title}"</strong></p>
          </div>
          <button className="feedback-close-btn" onClick={onClose} aria-label="Close">
            <FiX />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="feedback-form-body">
          {/* Star Rating */}
          <div className="star-rating-container">
            <label className="rating-label">How was the handover & quality?</label>
            <div className="stars-wrapper">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  className={`star-btn ${star <= (hoverRating || rating) ? 'filled' : ''}`}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  aria-label={`${star} Stars`}
                >
                  <FiStar />
                </button>
              ))}
            </div>
            <span className="rating-text">
              {rating === 5 ? '⭐⭐⭐⭐⭐ Exceptional (5/5)' :
               rating === 4 ? '⭐⭐⭐⭐ Great (4/5)' :
               rating === 3 ? '⭐⭐⭐ Average (3/5)' :
               rating === 2 ? '⭐⭐ Poor (2/5)' : '⭐ Critical Issue (1/5)'}
            </span>
          </div>

          {/* Comment */}
          <div className="form-field-group">
            <label>Comments & Notes (Optional)</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share details about punctuality, food packaging, temperature, and courteous communication..."
              rows={3}
              maxLength={500}
            />
          </div>

          {/* Complaint Flag */}
          <div className={`complaint-box ${isComplaint ? 'active' : ''}`}>
            <label className="complaint-checkbox-label">
              <input
                type="checkbox"
                checked={isComplaint}
                onChange={(e) => setIsComplaint(e.target.checked)}
              />
              <div className="complaint-label-content">
                <span className="complaint-title">
                  <FiAlertTriangle /> {complaintLabel}
                </span>
                <span className="complaint-hint">
                  {isDonorOrHotel 
                    ? 'Flagging this helps ensure only reliable volunteers & NGOs receive community meals.'
                    : 'Flagging this protects community health and triggers food safety reviews.'}
                </span>
              </div>
            </label>
          </div>

          {/* Actions */}
          <div className="feedback-actions">
            <button type="button" className="btn-cancel" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-submit-feedback" disabled={loading}>
              {loading ? 'Submitting...' : <><FiCheck /> Submit Feedback</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FeedbackForm;
