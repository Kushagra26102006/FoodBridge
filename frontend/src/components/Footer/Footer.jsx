import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';
import toast from 'react-hot-toast';
import { 
  FiHeart, 
  FiSend, 
  FiGithub, 
  FiTwitter, 
  FiLinkedin, 
  FiInstagram, 
  FiMapPin, 
  FiMail, 
  FiPhone,
  FiChevronRight
} from 'react-icons/fi';
import './Footer.css';

const Footer = () => {
  const { connected } = useSocket();
  const [email, setEmail] = useState('');

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email) return;
    toast.success('🎉 Thank you for subscribing to FoodBridge updates!');
    setEmail('');
  };

  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="container footer-grid">
          <div className="footer-brand">
            <Link to="/" className="footer-logo">
              <span className="logo-icon">🌉</span>
              <span className="logo-text">
                Food<span className="logo-highlight">Bridge</span>
              </span>
            </Link>
            <p className="footer-desc">
              Bridging surplus food to communities in need through real-time geospatial matching, 
              AI routing, and compassionate volunteer networks.
            </p>
            <div className="footer-socials">
              <a href="https://github.com" target="_blank" rel="noreferrer" className="social-icon" aria-label="GitHub">
                <FiGithub />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" className="social-icon" aria-label="Twitter">
                <FiTwitter />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="social-icon" aria-label="LinkedIn">
                <FiLinkedin />
              </a>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="social-icon" aria-label="Instagram">
                <FiInstagram />
              </a>
            </div>
          </div>

          <div className="footer-column">
            <h4>Quick Links</h4>
            <ul className="footer-links">
              <li>
                <Link to="/"><FiChevronRight /> Home</Link>
              </li>
              <li>
                <Link to="/donations"><FiChevronRight /> Browse Donations</Link>
              </li>
              <li>
                <Link to="/about"><FiChevronRight /> About Our Mission</Link>
              </li>
              <li>
                <Link to="/my-donations"><FiChevronRight /> My Activity</Link>
              </li>
              <li>
                <Link to="/profile"><FiChevronRight /> User Profile</Link>
              </li>
            </ul>
          </div>

          <div className="footer-column">
            <h4>Get Involved</h4>
            <ul className="footer-links">
              <li>
                <Link to="/register"><FiChevronRight /> Become a Volunteer</Link>
              </li>
              <li>
                <Link to="/register"><FiChevronRight /> Register as NGO</Link>
              </li>
              <li>
                <Link to="/register"><FiChevronRight /> Restaurant Partner</Link>
              </li>
              <li>
                <Link to="/donations"><FiChevronRight /> Donate Surplus Food</Link>
              </li>
              <li>
                <Link to="/about"><FiChevronRight /> Food Safety Guide</Link>
              </li>
            </ul>
          </div>

          <div className="footer-column footer-newsletter">
            <h4>Stay Connected</h4>
            <p>Subscribe for weekly impact summaries, zero-waste tips, and rescue alerts.</p>
            <form onSubmit={handleSubscribe} className="newsletter-form">
              <input 
                type="email" 
                placeholder="Enter your email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="newsletter-input"
                required
              />
              <button type="submit" className="newsletter-btn" aria-label="Subscribe">
                <FiSend />
              </button>
            </form>
            <div className="footer-status-pill">
              <span className={`status-dot ${connected ? 'active' : ''}`}></span>
              <span>{connected ? 'Real-Time Dispatch Engine Active' : 'Connecting to Network...'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-content">
          <p>© {new Date().getFullYear()} FoodBridge Platform. All rights reserved.</p>
          <p className="footer-love">
            Built with <FiHeart className="heart-icon" /> for a zero-hunger world
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
