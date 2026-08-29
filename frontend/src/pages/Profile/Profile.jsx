import React, { useState, useEffect } from 'react';
import FeedbackDisplay from '../../components/Feedback/FeedbackDisplay';
import FineAlert from '../../components/Fines/FineAlert';
import { useAuth } from '../../context/AuthContext';
import useGeolocation from '../../hooks/useGeolocation';
import api from '../../utils/api';
import { getRoleIcon, getRoleLabel, reverseGeocode } from '../../utils/helpers';
import toast from 'react-hot-toast';
import CountUp from 'react-countup';
import { 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiMapPin, 
  FiBriefcase, 
  FiCalendar, 
  FiAward, 
  FiNavigation,
  FiSave,
  FiTrendingUp
} from 'react-icons/fi';
import './Profile.css';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const { location: geoCoords } = useGeolocation();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    organization: user?.organization || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    zipCode: user?.address?.zipCode || '',
    lat: user?.location?.coordinates?.[1] || 28.6139,
    lng: user?.location?.coordinates?.[0] || 77.2090
  });

  useEffect(() => {
    fetchMyStats();
  }, []);

  const fetchMyStats = async () => {
    try {
      const res = await api.getMyStats();
      setStats(res.data);
    } catch (err) {
      console.error('Error loading my stats:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleDetectGps = async () => {
    toast.loading('Detecting GPS & autofilling address...', { id: 'profile-gps' });

    const applyAddress = async (lat, lng) => {
      try {
        const addr = await reverseGeocode(lat, lng);
        if (addr) {
          setFormData(prev => ({
            ...prev,
            street: addr.street || prev.street,
            city: addr.city || prev.city,
            state: addr.state || prev.state,
            zipCode: addr.zipCode || prev.zipCode,
            lat,
            lng
          }));
          toast.dismiss('profile-gps');
          toast.success();
        } else {
          setFormData(prev => ({ ...prev, lat, lng }));
          toast.dismiss('profile-gps');
          toast.success('📍 Live GPS coordinates synced!');
        }
      } catch (err) {
        setFormData(prev => ({ ...prev, lat, lng }));
        toast.dismiss('profile-gps');
        toast.success('📍 Live GPS coordinates synced!');
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          await applyAddress(pos.coords.latitude, pos.coords.longitude);
        },
        async () => {
          if (geoCoords?.lat && geoCoords?.lng) {
            await applyAddress(geoCoords.lat, geoCoords.lng);
          } else {
            toast.dismiss('profile-gps');
            toast.error('Unable to fetch live coordinates.');
          }
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else if (geoCoords?.lat && geoCoords?.lng) {
      await applyAddress(geoCoords.lat, geoCoords.lng);
    } else {
      toast.dismiss('profile-gps');
      toast.error('Geolocation is not supported.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        name: formData.name,
        phone: formData.phone,
        organization: formData.organization,
        address: {
          street: formData.street,
          city: formData.city,
          state: formData.state,
          zipCode: formData.zipCode
        },
        location: {
          type: 'Point',
          coordinates: [Number(formData.lng), Number(formData.lat)]
        }
      };

      const res = await api.updateProfile(payload);
      updateUser(res.data.user);
      toast.success('🎉 Profile details saved successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const totalMeals = stats?.totalMealsServed || user?.totalMealsServed || 0;
  const totalDonations = stats?.totalDonations || user?.totalDonations || 0;
  const totalClaims = stats?.totalClaims || user?.totalClaims || 0;
  const co2Saved = Math.round(totalMeals * 1.25);

  return (
    <div className="profile-page">
      <div className="container">
        <FineAlert />
        <div className="profile-layout">
          {/* Left Sidebar Profile Card */}
          <div className="profile-card-sidebar">
            <div className="profile-avatar-large">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <h2>{user?.name}</h2>
            <div className="profile-role-tag">
              {getRoleIcon(user?.role)} {getRoleLabel(user?.role)}
            </div>

            <div className="profile-meta-list">
              <div className="profile-meta-item">
                <FiMail /> <span>{user?.email}</span>
              </div>
              <div className="profile-meta-item">
                <FiPhone /> <span>{user?.phone || 'No phone added'}</span>
              </div>
              {user?.organization && (
                <div className="profile-meta-item">
                  <FiBriefcase /> <span>{user.organization}</span>
                </div>
              )}
              <div className="profile-meta-item">
                <FiMapPin /> <span>{user?.address?.city || 'Location not set'}</span>
              </div>
              <div className="profile-meta-item">
                <FiCalendar /> <span>Joined {new Date(user?.createdAt || Date.now()).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Badges */}
            <div className="badges-container">
              <h4>🏅 Community Badges</h4>
              <div className="badges-grid">
                <div className={`badge-item ${totalDonations > 0 || totalClaims > 0 ? 'unlocked' : ''}`}>
                  <span className="badge-emoji">🌟</span>
                  <span className="badge-name">First Step</span>
                </div>
                <div className={`badge-item ${totalMeals >= 50 ? 'unlocked' : ''}`}>
                  <span className="badge-emoji">🍲</span>
                  <span className="badge-name">50+ Feeds</span>
                </div>
                <div className={`badge-item ${totalClaims >= 5 ? 'unlocked' : ''}`}>
                  <span className="badge-emoji">🦸</span>
                  <span className="badge-name">Rescuer</span>
                </div>
                <div className={`badge-item ${co2Saved >= 100 ? 'unlocked' : ''}`}>
                  <span className="badge-emoji">🌱</span>
                  <span className="badge-name">Eco Hero</span>
                </div>
                <div className={`badge-item ${totalMeals >= 500 ? 'unlocked' : ''}`}>
                  <span className="badge-emoji">👑</span>
                  <span className="badge-name">Master</span>
                </div>
                <div className="badge-item unlocked">
                  <span className="badge-emoji">❤️</span>
                  <span className="badge-name">Bridge Hero</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Main Content Form */}
          <div className="profile-main-content">
            {/* Impact Metrics */}
            <div className="profile-section-card">
              <h3 className="profile-section-title">
                <FiTrendingUp style={{ color: '#06D6A0' }} /> Your Personal Impact
              </h3>
              <div className="profile-stats-grid">
                <div className="profile-stat-box">
                  <h3><CountUp end={totalDonations} duration={1.5} /></h3>
                  <p>Donations Posted</p>
                </div>
                <div className="profile-stat-box">
                  <h3><CountUp end={totalMeals} duration={1.5} /></h3>
                  <p>Total Meals Served</p>
                </div>
                <div className="profile-stat-box">
                  <h3><CountUp end={co2Saved} duration={1.5} suffix=" kg" /></h3>
                  <p>CO₂ Saved</p>
                </div>
              </div>
            </div>

            
            {/* Community Feedback & Trust Ratings */}
            <div className="profile-section-card">
              <h3 className="profile-section-title">
                ⭐ Community Trust & Feedback Ratings
              </h3>
              <FeedbackDisplay userId={user?._id} />
            </div>

            {/* Edit Profile Form */}
            <div className="profile-section-card">
              <h3 className="profile-section-title">
                <FiUser style={{ color: '#FF6B35' }} /> Edit Profile & Location
              </h3>

              <form onSubmit={handleSubmit}>
                <div className="profile-form-grid">
                  <div className="profile-form-field">
                    <label>Full Name *</label>
                    <input 
                      type="text" 
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="profile-form-field">
                    <label>Contact Phone</label>
                    <input 
                      type="tel" 
                      name="phone"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="profile-form-field profile-field-full">
                    <label>Organization / Restaurant / NGO Name (Optional)</label>
                    <input 
                      type="text" 
                      name="organization"
                      placeholder="e.g., City Food Bank or Olive Bistro"
                      value={formData.organization}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="profile-form-field profile-field-full">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label>Street Address</label>
                      <button 
                        type="button" 
                        onClick={handleDetectGps}
                        style={{ 
                          background: 'none', 
                          color: '#0077B6', 
                          fontSize: '0.82rem', 
                          fontWeight: '600',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <FiNavigation /> Auto-Sync GPS
                      </button>
                    </div>
                    <input 
                      type="text" 
                      name="street"
                      placeholder="e.g., 102 Park Avenue"
                      value={formData.street}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="profile-form-field">
                    <label>City</label>
                    <input 
                      type="text" 
                      name="city"
                      placeholder="e.g., Delhi"
                      value={formData.city}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="profile-form-field">
                    <label>State</label>
                    <input 
                      type="text" 
                      name="state"
                      placeholder="e.g., Delhi"
                      value={formData.state}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="profile-form-field">
                    <label>PIN / Zip Code</label>
                    <input 
                      type="text" 
                      name="zipCode"
                      placeholder="e.g., 110001"
                      value={formData.zipCode}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="btn-save-profile"
                  disabled={loading}
                >
                  <FiSave /> {loading ? 'Saving Changes...' : 'Save Profile Changes'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
