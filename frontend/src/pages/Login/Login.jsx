import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { FiMail, FiLock, FiArrowRight, FiShield } from 'react-icons/fi';
import './Login.css';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);

  const redirectPath = location.state?.from?.pathname || '/donations';

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      toast.error('Please enter your email and password');
      return;
    }

    setLoading(true);
    try {
      await login(formData);
      toast.success('🎉 Welcome back to FoodBridge!');
      navigate(redirectPath, { replace: true });
    } catch (error) {
      toast.error(error.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (role) => {
    const demos = {
      donor: { email: 'donor@example.com', password: 'password123' },
      volunteer: { email: 'volunteer@example.com', password: 'password123' },
      ngo: { email: 'ngo@example.com', password: 'password123' },
      restaurant: { email: 'restaurant@example.com', password: 'password123' }
    };
    setFormData(demos[role]);
    toast.success(`Filled ${role} demo credentials! Click Sign In.`);
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo-badge">🌉</div>
          <h1>Sign In to FoodBridge</h1>
          <p>Rescue food, support communities, and eliminate waste</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label>Email Address</label>
            <div className="auth-input-wrapper">
              <FiMail className="auth-input-icon" />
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

          <div className="auth-field">
            <label>Password</label>
            <div className="auth-input-wrapper">
              <FiLock className="auth-input-icon" />
              <input 
                type="password" 
                name="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn-auth-submit"
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Test Logins */}
        <div className="quick-login-section">
          <div className="quick-login-title">⚡ Quick Demo Test Accounts</div>
          <div className="quick-login-chips">
            <button type="button" className="quick-role-chip" onClick={() => fillDemoAccount('donor')}>
              🏠 Donor
            </button>
            <button type="button" className="quick-role-chip" onClick={() => fillDemoAccount('volunteer')}>
              🦸 Volunteer
            </button>
            <button type="button" className="quick-role-chip" onClick={() => fillDemoAccount('ngo')}>
              🏢 NGO
            </button>
            <button type="button" className="quick-role-chip" onClick={() => fillDemoAccount('restaurant')}>
              🍽️ Restaurant
            </button>
          </div>
        </div>

        <div className="auth-footer-text">
          Don't have an account yet?
          <Link to="/register">Create an account</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
