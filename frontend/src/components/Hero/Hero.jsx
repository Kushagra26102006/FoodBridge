import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FiArrowRight, FiMapPin, FiClock, FiHeart } from 'react-icons/fi';
import { motion } from 'framer-motion';
import CountUp from 'react-countup';
import './Hero.css';

const Hero = ({ stats }) => {
  const { isAuthenticated } = useAuth();
  const [currentSlogan, setCurrentSlogan] = useState(0);
  
  const slogans = [
    "Save Food, Feed Lives",
    "Bridge the Gap of Hunger",
    "Every Meal Matters",
    "Zero Waste, Full Plates"
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlogan(prev => (prev + 1) % slogans.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="hero-section">
      <div className="hero-bg-overlay"></div>
      <div className="hero-particles">
        {[...Array(20)].map((_, i) => (
          <div key={i} className={`particle particle-${i + 1}`}></div>
        ))}
      </div>
      
      <div className="hero-container container">
        <motion.div 
          className="hero-content"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <div className="hero-badge">
            <span className="badge-dot"></span>
            <span>Real-time Food Rescue Platform</span>
          </div>

          <h1 className="hero-title">
            <span className="hero-title-line">Don't Waste Food,</span>
            <span className="hero-title-highlight">
              {slogans[currentSlogan]}
            </span>
          </h1>

          <p className="hero-subtitle">
            Connect surplus food from restaurants and households with nearby NGOs and 
            volunteers in real-time. Powered by AI matching and smart routing algorithms.
          </p>

          <div className="hero-buttons">
            {isAuthenticated ? (
              <>
                <Link to="/donations" className="btn-hero-primary">
                  <FiMapPin /> Browse Donations
                  <FiArrowRight className="btn-arrow" />
                </Link>
                <Link to="/my-donations" className="btn-hero-secondary">
                  <FiHeart /> Donate Food
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className="btn-hero-primary">
                  Get Started Free
                  <FiArrowRight className="btn-arrow" />
                </Link>
                <Link to="/donations" className="btn-hero-secondary">
                  <FiMapPin /> View Live Map
                </Link>
              </>
            )}
          </div>

          <div className="hero-stats">
            <div className="hero-stat">
              <span className="hero-stat-number">
                <CountUp end={stats?.totalMealsServed || 1250} duration={2.5} separator="," />+
              </span>
              <span className="hero-stat-label">Meals Served</span>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat">
              <span className="hero-stat-number">
                <CountUp end={stats?.activeDonations || 48} duration={2} />
              </span>
              <span className="hero-stat-label">Active Donations</span>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat">
              <span className="hero-stat-number">
                <CountUp end={stats?.totalVolunteers || 320} duration={2.5} />+
              </span>
              <span className="hero-stat-label">Volunteers</span>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat">
              <span className="hero-stat-number">
                <CountUp end={stats?.co2SavedKg || 890} duration={2.5} /> kg
              </span>
              <span className="hero-stat-label">CO₂ Saved</span>
            </div>
          </div>
        </motion.div>

        <motion.div 
          className="hero-visual"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <div className="hero-image-wrapper">
            <img 
              src="/images/hero-bg.jpg" 
              alt="Food Donation" 
              className="hero-image"
            />
            <div className="hero-floating-card card-1">
              <span className="floating-icon">🍕</span>
              <div>
                <strong>New Donation</strong>
                <p>2 min ago • 50 servings</p>
              </div>
            </div>
            <div className="hero-floating-card card-2">
              <span className="floating-icon">✅</span>
              <div>
                <strong>Picked Up!</strong>
                <p>By City NGO</p>
              </div>
            </div>
            <div className="hero-floating-card card-3">
              <span className="floating-icon">📍</span>
              <div>
                <strong>3 nearby</strong>
                <p>Within 2km</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="hero-wave">
        <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 120L60 105C120 90 240 60 360 45C480 30 600 30 720 37.5C840 45 960 60 1080 67.5C1200 75 1320 75 1380 75L1440 75V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z" fill="var(--bg-primary)"/>
        </svg>
      </div>
    </section>
  );
};

export default Hero;