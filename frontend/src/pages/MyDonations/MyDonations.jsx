import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../hooks/useSocket';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { 
  formatTimeAgo, 
  formatTimeLeft, 
  getFoodTypeEmoji, 
  getFoodTypeLabel 
} from '../../utils/helpers';
import DonationForm from '../../components/DonationForm/DonationForm';
import FeedbackForm from '../../components/Feedback/FeedbackForm';
import FineAlert from '../../components/Fines/FineAlert';
import FrequentNGOList from '../../components/NGOs/FrequentNGOList';
import Loader from '../../components/Loader/Loader';
import { 
  FiPlus, 
  FiPackage, 
  FiHeart, 
  FiClock, 
  FiMapPin, 
  FiCheckCircle, 
  FiTruck, 
  FiUser, 
  FiPhone,
  FiAlertCircle,
  FiStar
} from 'react-icons/fi';
import './MyDonations.css';

const MyDonations = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const isDonorRole = user?.role === 'donor' || user?.role === 'restaurant';
  const [activeTab, setActiveTab] = useState(isDonorRole ? 'donations' : 'claims');
  const [myDonations, setMyDonations] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [activeFeedbackDonation, setActiveFeedbackDonation] = useState(null);

  useEffect(() => {
    setActiveTab(isDonorRole ? 'donations' : 'claims');
  }, [user]);

  useEffect(() => {
    loadActivityData();
  }, []);

  // Listen for real-time claim or status updates
  useEffect(() => {
    if (socket) {
      socket.on('donation:status_update', () => {
        loadActivityData();
      });
      socket.on('donation:claimed', () => {
        loadActivityData();
      });
    }
  }, [socket]);

  const loadActivityData = async () => {
    setLoading(true);
    try {
      const [donationsRes, claimsRes] = await Promise.all([
        isDonorRole ? api.getMyDonations().catch(() => ({ data: { donations: [] } })) : Promise.resolve({ data: { donations: [] } }),
        !isDonorRole ? api.getMyClaims().catch(() => ({ data: { donations: [] } })) : Promise.resolve({ data: { donations: [] } })
      ]);

      setMyDonations(donationsRes.data?.donations || []);
      setMyClaims(claimsRes.data?.donations || []);
    } catch (err) {
      console.error('Error loading my activity:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (donationId, newStatus) => {
    try {
      await api.updateDonationStatus(donationId, newStatus);
      toast.success(`🎉 Donation marked as ${newStatus.replace('_', ' ')}!`);
      
      // Update local state
      setMyDonations(prev => 
        prev.map(d => d._id === donationId ? { ...d, status: newStatus } : d)
      );
      setMyClaims(prev => 
        prev.map(d => d._id === donationId ? { ...d, status: newStatus } : d)
      );
    } catch (err) {
      toast.error(err.message || 'Failed to update donation status');
    }
  };

  const handleDonationCreated = (newDonation) => {
    setMyDonations(prev => [newDonation, ...prev]);
  };

  return (
    <div className="my-donations-page">
      <div className="container">
        {/* Fine & Penalty Warning Alert */}
        <FineAlert onUnlocked={loadActivityData} />

        {/* Header */}
        <div className="my-donations-header">
          <div>
            <h1>{isDonorRole ? 'My Food Donations' : 'My Rescue & Delivery Activity'}</h1>
            <p>
              {isDonorRole 
                ? 'Manage your listed meals, track volunteer handovers, and rate NGO reliability'
                : 'Track claimed pickups, deliver to community kitchens, and submit quality feedback'}
            </p>
          </div>

          {isDonorRole ? (
            <button className="btn-primary" onClick={() => setShowDonateModal(true)}>
              <FiPlus /> Donate Food
            </button>
          ) : (
            <a href="/donations" className="btn-primary">
              <FiHeart /> Find Food to Rescue
            </a>
          )}
        </div>

        {/* Dynamic Tabs based on Role */}
        <div className="my-activity-tabs">
          {isDonorRole ? (
            <button className="activity-tab-btn active">
              <FiPackage /> My Listed Donations
              <span className="activity-tab-count">{myDonations.length}</span>
            </button>
          ) : (
            <button className="activity-tab-btn active">
              <FiHeart /> My Claimed Rescues
              <span className="activity-tab-count">{myClaims.length}</span>
            </button>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <Loader />
        ) : activeTab === 'donations' ? (
          /* Tab 1: My Donations */
          myDonations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'white', borderRadius: '20px' }}>
              <span style={{ fontSize: '3rem' }}>🍲</span>
              <h3 style={{ margin: '12px 0 6px' }}>No Food Donations Yet</h3>
              <p style={{ color: '#777', marginBottom: '20px' }}>
                Have excess cooked food, fresh produce, or groceries? Share it with local communities now!
              </p>
              <button className="btn-primary" onClick={() => setShowDonateModal(true)}>
                <FiPlus /> List Your First Meal
              </button>
            </div>
          ) : (
            <div className="activity-items-grid">
              {myDonations.map(donation => (
                <div key={donation._id} className="activity-card">
                  <div className="activity-card-top">
                    <div className="activity-card-info">
                      <div className="activity-food-icon">
                        {getFoodTypeEmoji(donation.foodType)}
                      </div>
                      <div className="activity-title-block">
                        <h3>{donation.title}</h3>
                        <span className="activity-time-text">
                          Posted {formatTimeAgo(donation.createdAt)} • Expiry: {formatTimeLeft(donation.expiresAt)}
                        </span>
                      </div>
                    </div>

                    <span className={`activity-status-tag ${donation.status}`}>
                      {donation.status === 'available' ? '🟢 Available' :
                       donation.status === 'claimed' ? '🟡 Claimed' :
                       donation.status === 'picked_up' ? '🔵 Picked Up' :
                       donation.status === 'delivered' ? '🟣 Delivered' :
                       '🔴 Expired'}
                    </span>
                  </div>

                  <div className="activity-details-grid">
                    <div className="activity-detail-col">
                      <span>Servings</span>
                      <strong>{donation.servings} Meals</strong>
                    </div>
                    <div className="activity-detail-col">
                      <span>Quantity</span>
                      <strong>{donation.quantity?.amount} {donation.quantity?.unit}</strong>
                    </div>
                    <div className="activity-detail-col">
                      <span>Category</span>
                      <strong>{getFoodTypeLabel(donation.foodType)}</strong>
                    </div>
                    <div className="activity-detail-col">
                      <span>Pickup City</span>
                      <strong>{donation.pickupAddress?.city || 'Delhi'}</strong>
                    </div>
                  </div>

                  {/* If claimed by a volunteer / NGO */}
                  {donation.claimedBy && (
                    <div className="activity-party-box">
                      <div className="party-info">
                        <div className="party-avatar">
                          {donation.claimedBy?.name?.charAt(0).toUpperCase() || 'V'}
                        </div>
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.92rem' }}>
                            Claimed by {donation.claimedBy?.name} ({donation.claimedBy?.role})
                          </strong>
                          <span style={{ fontSize: '0.82rem', color: '#666' }}>
                            {donation.claimedBy?.phone ? `📞 ${donation.claimedBy?.phone}` : 'Arranging pickup'}
                          </span>
                        </div>
                      </div>

                      {donation.status === 'claimed' && (
                        <button 
                          className="btn-status-pickup"
                          onClick={() => handleUpdateStatus(donation._id, 'picked_up')}
                        >
                          <FiTruck /> Mark Handed Over
                        </button>
                      )}
                    </div>
                  )}

                  {/* Action Buttons for Handover & Feedback */}
                  <div className="activity-actions-bar">
                    {donation.status === 'picked_up' && (
                      <button 
                        className="btn-status-deliver"
                        onClick={() => handleUpdateStatus(donation._id, 'delivered')}
                      >
                        <FiCheckCircle /> Confirm Delivery Complete
                      </button>
                    )}

                    {(donation.status === 'delivered' || donation.status === 'completed') && (
                      <button 
                        className="btn-feedback-action"
                        onClick={() => setActiveFeedbackDonation(donation)}
                      >
                        <FiStar /> Rate Recipient / Report No-Show
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          /* Tab 2: My Claims */
          myClaims.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'white', borderRadius: '20px' }}>
              <span style={{ fontSize: '3rem' }}>🦸</span>
              <h3 style={{ margin: '12px 0 6px' }}>No Food Claimed Yet</h3>
              <p style={{ color: '#777', marginBottom: '20px' }}>
                Browse our real-time map to find and rescue nearby surplus meals today!
              </p>
              <a href="/donations" className="btn-primary">
                Browse Available Donations
              </a>
            </div>
          ) : (
            <div className="activity-items-grid">
              {myClaims.map(donation => (
                <div key={donation._id} className="activity-card">
                  <div className="activity-card-top">
                    <div className="activity-card-info">
                      <div className="activity-food-icon">
                        {getFoodTypeEmoji(donation.foodType)}
                      </div>
                      <div className="activity-title-block">
                        <h3>{donation.title}</h3>
                        <span className="activity-time-text">
                          Claimed by you • Expiry: {formatTimeLeft(donation.expiresAt)}
                        </span>
                      </div>
                    </div>

                    <span className={`activity-status-tag ${donation.status}`}>
                      {donation.status === 'claimed' ? '🟡 Awaiting Pickup' :
                       donation.status === 'picked_up' ? '🔵 In Transit' :
                       '🟣 Delivered'}
                    </span>
                  </div>

                  <div className="activity-details-grid">
                    <div className="activity-detail-col">
                      <span>Servings</span>
                      <strong>{donation.servings} People</strong>
                    </div>
                    <div className="activity-detail-col">
                      <span>Donor</span>
                      <strong>{donation.donor?.name || 'Community Donor'}</strong>
                    </div>
                    <div className="activity-detail-col">
                      <span>Donor Phone</span>
                      <strong>{donation.contactPhone || donation.donor?.phone || 'On Request'}</strong>
                    </div>
                    <div className="activity-detail-col">
                      <span>Pickup Address</span>
                      <strong>{donation.pickupAddress?.street}, {donation.pickupAddress?.city}</strong>
                    </div>
                  </div>

                  {/* Actions for Claimer */}
                  <div className="activity-actions-bar">
                    {donation.status === 'claimed' && (
                      <button 
                        className="btn-status-pickup"
                        onClick={() => handleUpdateStatus(donation._id, 'picked_up')}
                      >
                        <FiTruck /> I Have Picked Up This Food
                      </button>
                    )}

                    {donation.status === 'picked_up' && (
                      <button 
                        className="btn-status-deliver"
                        onClick={() => handleUpdateStatus(donation._id, 'delivered')}
                      >
                        <FiCheckCircle /> Mark as Successfully Distributed
                      </button>
                    )}

                    {(donation.status === 'delivered' || donation.status === 'completed') && (
                      <button 
                        className="btn-feedback-action"
                        onClick={() => setActiveFeedbackDonation(donation)}
                      >
                        <FiStar /> Rate Food Quality / Donor
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Feature 5: Top Frequent NGOs section for Donors & Hotels */}
        {isDonorRole && <FrequentNGOList />}

        {/* Donation Modal */}
        {showDonateModal && (
          <DonationForm 
            onClose={() => setShowDonateModal(false)}
            onCreated={handleDonationCreated}
          />
        )}

        {/* Feedback Modal */}
        {activeFeedbackDonation && (
          <FeedbackForm
            donation={activeFeedbackDonation}
            onClose={() => setActiveFeedbackDonation(null)}
            onSubmitted={() => {
              setActiveFeedbackDonation(null);
              loadActivityData();
            }}
          />
        )}
      </div>
    </div>
  );
};

export default MyDonations;
