import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import useGeolocation from '../../hooks/useGeolocation';
import { reverseGeocode } from '../../utils/helpers';
import toast from 'react-hot-toast';
import { FiNavigation } from 'react-icons/fi';
import './Register.css';

const ROLES = [
  { id: 'donor', label: 'Household', emoji: '🏠', desc: 'Share cooked home meals' },
  { id: 'volunteer', label: 'Volunteer', emoji: '🦸', desc: 'Rescue & deliver food' },
  { id: 'ngo', label: 'NGO / Shelter', emoji: '🏢', desc: 'Receive bulk meals' },
  { id: 'restaurant', label: 'Restaurant', emoji: '🍽️', desc: 'Donate kitchen surplus' }
];

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { location: geoCoords } = useGeolocation();

  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState('volunteer');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    organization: '',
    street: '',
    city: 'Delhi',
    state: 'Delhi',
    zipCode: '110001',
    lat: 28.6139,
    lng: 77.2090
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleDetectLocation = async () => {
    toast.loading('Detecting GPS & autofilling address...', { id: 'gps-fetch' });

    const applyAddress = async (latitude, longitude) => {
      try {
        const addressData = await reverseGeocode(latitude, longitude);
        if (addressData) {
          setFormData(prev => ({
            ...prev,
            street: addressData.street || prev.street,
            city: addressData.city || prev.city,
            state: addressData.state || prev.state,
            zipCode: addressData.zipCode || prev.zipCode,
            lat: latitude,
            lng: longitude
          }));
          toast.dismiss('gps-fetch');
          toast.success(`📍 Address detected: ${addressData.city}, ${addressData.state} (${addressData.zipCode})`);
        } else {
          setFormData(prev => ({ ...prev, lat: latitude, lng: longitude }));
          toast.dismiss('gps-fetch');
          toast.success('📍 Live GPS coordinates synced!');
        }
      } catch (err) {
        setFormData(prev => ({ ...prev, lat: latitude, lng: longitude }));
        toast.dismiss('gps-fetch');
        toast.success('📍 Live GPS coordinates synced!');
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          await applyAddress(position.coords.latitude, position.coords.longitude);
        },
        async (error) => {
          if (geoCoords?.lat && geoCoords?.lng) {
            await applyAddress(geoCoords.lat, geoCoords.lng);
          } else {
            toast.dismiss('gps-fetch');
            toast.error('Could not access GPS. Please ensure location permissions are allowed.');
          }
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else if (geoCoords?.lat && geoCoords?.lng) {
      await applyAddress(geoCoords.lat, geoCoords.lng);
    } else {
      toast.dismiss('gps-fetch');
      toast.error('Geolocation is not supported by your browser.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.password) {
      toast.error('Please fill in all required fields.');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const userData = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: selectedRole,
        phone: formData.phone,
        organization: formData.organization,
        address: {
          street: formData.street || '',
          city: formData.city || 'Delhi',
          state: formData.state || 'Delhi',
          zipCode: formData.zipCode || '110001'
        },
        location: {
          type: 'Point',
          coordinates: [Number(formData.lng) || 77.2090, Number(formData.lat) || 28.6139]
        }
      };

      await register(userData);
      toast.success('🎉 Welcome to FoodBridge! Your account is active.');
      navigate('/donations', { replace: true });
    } catch (error) {
      toast.error(error.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <div className="register-header">
          <h1>Join FoodBridge</h1>
          <p>Choose your role to start saving meals or coordinating rescues</p>
        </div>

        {/* Role Selector */}
        <div>
          <label style={{ fontSize: '0.86rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px', display: 'block' }}>
            I want to join as a:
          </label>
          <div className="role-selection-grid">
            {ROLES.map(role => (
              <div
                key={role.id}
                className={`role-select-box ${selectedRole === role.id ? 'selected' : ''}`}
                onClick={() => setSelectedRole(role.id)}
              >
                <span className="role-emoji">{role.emoji}</span>
                <span className="role-name">{role.label}</span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="register-form">
          <div className="register-grid-2">
            <div className="register-field">
              <label>Full Name *</label>
              <input 
                type="text" 
                name="name"
                placeholder="John Doe"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="register-field">
              <label>Email Address *</label>
              <input 
                type="email" 
                name="email"
                placeholder="name@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="register-grid-2">
            <div className="register-field">
              <label>Password (min. 6 characters) *</label>
              <input 
                type="password" 
                name="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="register-field">
              <label>Contact Phone</label>
              <input 
                type="tel" 
                name="phone"
                placeholder="+91 98765 43210"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>
          </div>

          {(selectedRole === 'ngo' || selectedRole === 'restaurant') && (
            <div className="register-field">
              <label>Organization or Restaurant Name *</label>
              <input 
                type="text" 
                name="organization"
                placeholder="e.g., Robin Hood Army or Green Leaf Cafe"
                value={formData.organization}
                onChange={handleChange}
                required
              />
            </div>
          )}

          {/* Address & GPS */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label style={{ fontSize: '0.86rem', fontWeight: '600' }}>Primary Location & Address</label>
              <button 
                type="button" 
                onClick={handleDetectLocation}
                style={{ 
                  background: '#e0f2fe', 
                  color: '#0369a1', 
                  fontSize: '0.8rem', 
                  fontWeight: '700',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <FiNavigation /> Auto-Detect GPS & Fill Address
              </button>
            </div>

            <div className="register-grid-3">
              <div className="register-field">
                <input 
                  type="text" 
                  name="city"
                  placeholder="City"
                  value={formData.city}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="register-field">
                <input 
                  type="text" 
                  name="state"
                  placeholder="State"
                  value={formData.state}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="register-field">
                <input 
                  type="text" 
                  name="zipCode"
                  placeholder="Zip / PIN"
                  value={formData.zipCode}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          <button 
            type="submit" 
            className="btn-register-submit"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : '🚀 Create Free Account'}
          </button>
        </form>

        <div className="register-footer-text">
          Already have an account?
          <Link to="/login">Sign In</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
