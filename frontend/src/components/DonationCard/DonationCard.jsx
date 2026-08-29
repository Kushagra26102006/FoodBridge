import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  getUrgencyColor, 
  getFoodTypeEmoji, 
  getFoodTypeLabel, 
  formatTimeLeft 
} from '../../utils/helpers';
import ClaimModal from '../ClaimModal/ClaimModal';
import { FiClock, FiUsers, FiMapPin, FiHeart, FiInfo, FiArrowRight } from 'react-icons/fi';
import './DonationCard.css';

export const getFoodImage = (donation) => {
  if (donation?.images && donation.images.length > 0) {
    const img = donation.images[0];
    if (img.startsWith('http') || img.startsWith('/images/')) return img;
    const backendBase = process.env.REACT_APP_API_URL
  ? process.env.REACT_APP_API_URL.replace(/\/api\/?$/, '')
  : 'https://foodbridge-1-mmv4.onrender.com';
    return `${backendBase}${img}`;
  }

  const title = (donation?.title || '').toLowerCase();
  const type = donation?.foodType || 'cooked';

  if (title.includes('biryani') || title.includes('rice') || title.includes('khichdi') || title.includes('pulao')) {
    return '/images/food-biryani.jpg';
  }
  if (title.includes('pasta') || title.includes('noodle') || title.includes('italian')) {
    return '/images/food-pasta.jpg';
  }
  if (title.includes('box') || title.includes('thali') || title.includes('meal')) {
    return '/images/food-mealbox.jpg';
  }
  if (title.includes('fruit') || title.includes('apple') || title.includes('banana')) {
    return '/images/food-fruits.jpg';
  }
  if (title.includes('dessert') || title.includes('sweet') || title.includes('cake') || title.includes('pastry')) {
    return '/images/food-dessert.jpg';
  }
  if (type === 'bakery') return '/images/food-bakery.jpg';
  if (type === 'dairy') return '/images/food-dairy.jpg';
  if (type === 'beverages') return '/images/food-beverages.jpg';
  if (type === 'fruits_vegetables' || type === 'raw') return '/images/food-fruits.jpg';
  if (type === 'packaged') return '/images/food-packaged.jpg';

  return '/images/food-cooked.jpg';
};

const DonationCard = ({ donation, onClaimed }) => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showClaimModal, setShowClaimModal] = useState(false);

  const urgencyColor = getUrgencyColor(donation.urgencyLevel);
  const timeLeft = formatTimeLeft(donation.expiresAt);
  const isExpired = timeLeft === 'Expired';
  const isOwner = user && donation.donor?._id === user._id;
  const isClaimerRole = user && (user.role === 'volunteer' || user.role === 'ngo');
  const isAvailable = donation.status === 'available' && !isExpired;

  const imageSrc = getFoodImage(donation);

  const handleActionClick = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setShowClaimModal(true);
  };

  const donorDisplayName = donation.donor?.organization || donation.donor?.name || 'Community Donor';
  const donorRole = donation.donor?.role || 'donor';
  const donorInitial = donorDisplayName.charAt(0).toUpperCase();

  return (
    <>
      <div 
        className={`donation-card ${isExpired ? 'expired' : ''}`} 
        onClick={() => isAvailable && handleActionClick()}
      >
        {/* Floating Badges */}
        <div className="donation-card-badges">
          <span 
            className="urgency-badge" 
            style={{ 
              background: urgencyColor,
              color: '#ffffff',
              boxShadow: `0 3px 10px ${urgencyColor}60` 
            }}
          >
            <FiClock /> {timeLeft}
          </span>
          
          <span className="food-type-badge">
            {getFoodTypeEmoji(donation.foodType)} {getFoodTypeLabel(donation.foodType)}
          </span>
        </div>

        {/* Distinct Food Image */}
        <div className="donation-card-image">
          <img 
            src={imageSrc} 
            alt={donation.title} 
            loading="lazy"
            onError={(e) => { e.target.src = '/images/food-cooked.jpg'; }}
          />
        </div>

        {/* Card Body */}
        <div className="donation-card-body">
          <h3 className="donation-card-title" title={donation.title}>
            {donation.title}
          </h3>

          <p className="donation-card-desc">
            {donation.description}
          </p>

          <div className="donation-card-meta">
            <div className="meta-item">
              <FiUsers className="meta-icon" />
              <span><strong>{donation.servings}</strong> Servings</span>
            </div>

            <div className="meta-item">
              <FiMapPin className="meta-icon" />
              <span>{donation.pickupAddress?.city || 'Delhi NCR'}</span>
            </div>
          </div>

          {/* Cleaned Donor Preview */}
          <div className="donor-info-preview">
            <div className="donor-avatar-circle">
              {donorInitial}
            </div>
            <div className="donor-text-details">
              <span className="donor-name-tag">{donorDisplayName}</span>
              <span className={`donor-role-badge role-${donorRole}`}>
                {donorRole === 'restaurant' ? '🍽️ Restaurant' : donorRole === 'ngo' ? '🏢 NGO' : donorRole === 'volunteer' ? '🦸 Volunteer' : '🏠 Donor'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Button Footer */}
        <div className="donation-card-footer" onClick={(e) => e.stopPropagation()}>
          {isExpired ? (
            <button className="btn-expired" disabled>
              ⏳ Expired
            </button>
          ) : donation.status === 'claimed' ? (
            <button className="btn-claimed-locked" disabled>
              🔒 Claimed by Rescuer
            </button>
          ) : donation.status === 'picked_up' ? (
            <button className="btn-claimed-locked" disabled>
              🚚 In Transit
            </button>
          ) : donation.status === 'delivered' ? (
            <button className="btn-claimed-locked" disabled>
              ✅ Rescued & Delivered
            </button>
          ) : isClaimerRole && !isOwner ? (
            <button 
              className="btn-gradient-claim" 
              onClick={() => setShowClaimModal(true)}
            >
              <FiHeart /> Claim Donation <FiArrowRight />
            </button>
          ) : !isAuthenticated ? (
            <button 
              className="btn-gradient-details" 
              onClick={() => navigate('/login')}
            >
              <FiInfo /> View Details & Location <FiArrowRight />
            </button>
          ) : isOwner ? (
            <button 
              className="btn-gradient-owner" 
              onClick={() => setShowClaimModal(true)}
            >
              🟢 Your Listed Meal • View Details <FiArrowRight />
            </button>
          ) : (
            <button 
              className="btn-gradient-details" 
              onClick={() => setShowClaimModal(true)}
            >
              <FiInfo /> View Details & Location <FiArrowRight />
            </button>
          )}
        </div>
      </div>

      {showClaimModal && (
        <ClaimModal
          donation={donation}
          onClose={() => setShowClaimModal(false)}
          onClaimed={(id) => {
            onClaimed && onClaimed(id);
            setShowClaimModal(false);
          }}
        />
      )}
    </>
  );
};

export default DonationCard;
