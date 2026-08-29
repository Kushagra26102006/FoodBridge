import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { FiStar, FiAlertCircle, FiMessageSquare, FiUser } from 'react-icons/fi';
import './FeedbackDisplay.css';

const FeedbackDisplay = ({ userId }) => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [summary, setSummary] = useState({ averageRating: 5.0, count: 0, complaintsCount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      loadFeedbacks();
    }
  }, [userId]);

  const loadFeedbacks = async () => {
    setLoading(true);
    try {
      const res = await api.getUserFeedback(userId);
      if (res.success && res.data) {
        setFeedbacks(res.data.feedbacks || []);
        setSummary({
          averageRating: res.data.averageRating || 5.0,
          count: res.data.count || 0,
          complaintsCount: res.data.complaintsCount || 0
        });
      }
    } catch (err) {
      console.error('Error fetching feedbacks:', err);
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (num) => {
    return [1, 2, 3, 4, 5].map((i) => (
      <FiStar key={i} className={`display-star ${i <= num ? 'filled' : ''}`} />
    ));
  };

  if (loading) {
    return <div className="feedback-display-loading">Loading community trust ratings...</div>;
  }

  return (
    <div className="feedback-display-container">
      <div className="feedback-summary-header">
        <div className="summary-score-box">
          <span className="big-rating-number">{summary.averageRating.toFixed(1)}</span>
          <div className="stars-row">{renderStars(Math.round(summary.averageRating))}</div>
          <span className="total-reviews-count">Based on {summary.count} community reviews</span>
        </div>

        {summary.complaintsCount > 0 && (
          <div className="complaint-warning-badge">
            <FiAlertCircle /> {summary.complaintsCount} Reported Complaints
          </div>
        )}
      </div>

      <div className="feedback-reviews-list">
        {feedbacks.length === 0 ? (
          <div className="no-feedbacks-msg">
            <FiMessageSquare /> No reviews yet. Completed food handovers will appear here.
          </div>
        ) : (
          feedbacks.map((f) => (
            <div key={f._id} className="feedback-item-card">
              <div className="item-card-top">
                <div className="reviewer-info">
                  <div className="reviewer-avatar">
                    {f.reviewer?.name?.charAt(0).toUpperCase() || <FiUser />}
                  </div>
                  <div>
                    <span className="reviewer-name">{f.reviewer?.name || 'Community Member'}</span>
                    <span className="reviewer-role-tag">{f.reviewer?.role}</span>
                  </div>
                </div>
                <div className="item-stars-date">
                  <div className="stars-row">{renderStars(f.rating)}</div>
                  <span className="item-date">{new Date(f.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              {f.comment && <p className="item-comment">"{f.comment}"</p>}

              {f.isComplaint && (
                <div className="item-complaint-flag">
                  <FiAlertCircle /> Flagged: {f.complaintType === 'bad_food_quality' ? 'Bad Food Quality Report' : 'No-Show Report'}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default FeedbackDisplay;
