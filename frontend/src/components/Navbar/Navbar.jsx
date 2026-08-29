import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import NotificationBell from '../NotificationBell/NotificationBell';
import { FiMenu, FiX, FiLogOut, FiUser, FiHeart, FiHome, FiInfo, FiList } from 'react-icons/fi';
import { MdFastfood } from 'react-icons/md';
import './Navbar.css';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileMenuOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className={`navbar ${isScrolled ? 'navbar-scrolled' : ''}`}>
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <span className="logo-icon">🌉</span>
          <span className="logo-text">
            Food<span className="logo-highlight">Bridge</span>
          </span>
          {connected && <span className="live-dot" title="Real-time connected"></span>}
        </Link>

        <div className={`navbar-menu ${mobileMenuOpen ? 'active' : ''}`}>
          <Link 
            to="/" 
            className={`nav-link ${isActive('/') ? 'active' : ''}`}
            onClick={() => setMobileMenuOpen(false)}
          >
            <FiHome /> Home
          </Link>
          <Link 
            to="/donations" 
            className={`nav-link ${isActive('/donations') ? 'active' : ''}`}
            onClick={() => setMobileMenuOpen(false)}
          >
            <MdFastfood /> Donations
          </Link>
          <Link 
            to="/about" 
            className={`nav-link ${isActive('/about') ? 'active' : ''}`}
            onClick={() => setMobileMenuOpen(false)}
          >
            <FiInfo /> About
          </Link>

          {isAuthenticated ? (
            <>
              <Link 
                to="/my-donations" 
                className={`nav-link ${isActive('/my-donations') ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <FiList /> My Activity
              </Link>
              <div className="nav-user-section">
                <NotificationBell />
                <Link 
                  to="/profile" 
                  className="nav-profile-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <div className="nav-avatar">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                  <span className="nav-username">{user?.name?.split(' ')[0]}</span>
                </Link>
                <button className="nav-logout-btn" onClick={handleLogout}>
                  <FiLogOut />
                </button>
              </div>
            </>
          ) : (
            <div className="nav-auth-buttons">
              <Link 
                to="/login" 
                className="btn-nav-login"
                onClick={() => setMobileMenuOpen(false)}
              >
                Sign In
              </Link>
              <Link 
                to="/register" 
                className="btn-nav-register"
                onClick={() => setMobileMenuOpen(false)}
              >
                <FiHeart /> Join Now
              </Link>
            </div>
          )}
        </div>

        <button 
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <FiX /> : <FiMenu />}
        </button>
      </div>
    </nav>
  );
};

export default Navbar;