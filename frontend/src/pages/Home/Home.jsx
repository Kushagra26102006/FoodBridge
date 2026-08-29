import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { useSocket } from '../../context/SocketContext';
import Hero from '../../components/Hero/Hero';
import ImpactStats from '../../components/ImpactStats/ImpactStats';
import DonationCard from '../../components/DonationCard/DonationCard';
import LiveMap from '../../components/LiveMap/LiveMap';
import LiveOrdersScroller from '../../components/Home/LiveOrdersScroller';
import AIAssistant from '../../components/AIAssistant/AIAssistant';
import { 
  FiArrowRight, 
  FiMapPin, 
  FiHeart, 
  FiShield, 
  FiZap, 
  FiUsers, 
  FiPlus, 
  FiActivity
} from 'react-icons/fi';
import './Home.css';

const Home = () => {
  const { socket } = useSocket();
  const [stats, setStats] = useState(null);
  const [recentDonations, setRecentDonations] = useState([]);
  const [mapMarkers, setMapMarkers] = useState({ donations: [], volunteers: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHomeData();
  }, []);

  // Listen for new donations via WebSocket
  useEffect(() => {
    if (socket) {
      socket.on('donation:new', (newDonation) => {
        setRecentDonations(prev => [newDonation, ...prev.slice(0, 5)]);
        setMapMarkers(prev => ({
          ...prev,
          donations: [newDonation, ...prev.donations]
        }));
      });
    }
    return () => {
      if (socket) socket.off('donation:new');
    };
  }, [socket]);

  const loadHomeData = async () => {
    try {
      setLoading(true);
      const [statsRes, donationsRes, mapRes] = await Promise.all([
        api.getStats().catch(() => ({ data: { overview: {} } })),
        api.getDonations({ limit: 6, sortBy: 'urgencyScore' }).catch(() => ({ data: { donations: [] } })),
        api.getMapMarkers().catch(() => ({ data: { donations: [], volunteers: [] } }))
      ]);

      setStats(statsRes.data?.overview || {});
      setRecentDonations(donationsRes.data?.donations || []);
      setMapMarkers({
        donations: mapRes.data?.donations || [],
        volunteers: mapRes.data?.volunteers || [],
        ngos: mapRes.data?.ngos || []
      });
    } catch (err) {
      console.error('Error loading home data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClaimSuccess = (claimedId) => {
    setRecentDonations(prev => 
      prev.map(d => d._id === claimedId ? { ...d, status: 'claimed' } : d)
    );
  };

  return (
    <div className="home-page">
      {/* 1. Hero Section */}
      <Hero stats={stats} />

      {/* 2. Urgent Live Donations */}
      <section className="container">
        <div className="section-header-centered">
          <span className="section-tag">🔴 Immediate Action Needed</span>
          <h2 className="section-title">
            Urgent <span className="gradient-text">Food Rescues</span>
          </h2>
          <p className="section-subtitle">
            Fresh meals and grocery surplus that need immediate pickup before they expire.
          </p>
        </div>

        {recentDonations.length === 0 && !loading ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px' }}>
            <p style={{ fontSize: '1.1rem', color: '#666' }}>🎉 All current food has been claimed! Be the first to donate.</p>
            <Link to="/donations" className="btn-primary" style={{ marginTop: '16px' }}>
              <FiPlus /> List New Food
            </Link>
          </div>
        ) : (
          <div className="donations-grid-home">
            {recentDonations.map(donation => (
              <DonationCard 
                key={donation._id} 
                donation={donation} 
                onClaimed={handleClaimSuccess}
              />
            ))}
          </div>
        )}

        <div className="view-all-wrapper">
          <Link to="/donations" className="btn-primary">
            Explore All Available Food <FiArrowRight />
          </Link>
        </div>
      </section>

      {/* 3. Live Interactive Map */}
      <section className="container">
        <div className="section-header-centered">
          <span className="section-tag">🗺️ Real-Time Radar</span>
          <h2 className="section-title">
            Live <span className="gradient-text-blue">Food Rescue Map</span>
          </h2>
          <p className="section-subtitle">
            Watch surplus food listings and nearby volunteers connect on our dynamic geospatial grid.
          </p>
        </div>

        <LiveMap 
          donations={mapMarkers.donations}
          volunteers={mapMarkers.volunteers}
          ngos={mapMarkers.ngos}
          onClaimSuccess={handleClaimSuccess}
        />
      </section>

      {/* 4. Global Impact Counters */}
      <ImpactStats stats={stats} />

      {/* 5. How FoodBridge Works */}
      <section className="container">
        <div className="section-header-centered">
          <span className="section-tag">⚡ Fast & Intelligent</span>
          <h2 className="section-title">
            How <span className="gradient-text">FoodBridge</span> Works
          </h2>
          <p className="section-subtitle">
            A seamless bridge connecting donors, volunteers, and hungry people within minutes.
          </p>
        </div>

        <div className="steps-grid">
          <div className="step-card">
            <span className="step-badge-number">1</span>
            <div className="step-icon">📱</div>
            <h3>Post Food Surplus</h3>
            <p>Restaurants or households post excess prepared meals or produce with photos and expiry time.</p>
          </div>

          <div className="step-card">
            <span className="step-badge-number">2</span>
            <div className="step-icon">🧠</div>
            <h3>AI & KD-Tree Matching</h3>
            <p>Our spatial algorithms pinpoint the nearest active volunteers and NGOs within milliseconds.</p>
          </div>

          <div className="step-card">
            <span className="step-badge-number">3</span>
            <div className="step-icon">🚗</div>
            <h3>Instant Pickup & Claim</h3>
            <p>A nearby volunteer claims the batch, gets GPS directions, and collects the packed food.</p>
          </div>

          <div className="step-card">
            <span className="step-badge-number">4</span>
            <div className="step-icon">🍽️</div>
            <h3>Nourish Communities</h3>
            <p>Meals are distributed to shelters or families in need, preventing waste and CO2 emissions.</p>
          </div>
        </div>
      </section>

      {/* 6. Roles Showcase */}
      <section className="container">
        <div className="section-header-centered">
          <span className="section-tag">🤝 Everyone Can Participate</span>
          <h2 className="section-title">
            Join the <span className="gradient-text-green">Zero-Waste Movement</span>
          </h2>
          <p className="section-subtitle">
            Whether you have extra meals or a helping hand, you make a measurable difference.
          </p>
        </div>

        <div className="roles-grid">
          <div className="role-card-item">
            <div className="role-image-box">
              <img src="/images/restaurant.jpg" alt="Restaurants & Caterers" />
              <span className="role-badge-overlay">🍽️ Restaurants</span>
            </div>
            <div className="role-card-body">
              <h3>Restaurants & Hotels</h3>
              <p>Turn end-of-day kitchen surplus into social impact tax credits and zero-landfill milestones.</p>
              <Link to="/register" className="role-link">
                Partner with us <FiArrowRight />
              </Link>
            </div>
          </div>

          <div className="role-card-item">
            <div className="role-image-box">
              <img src="/images/volunteer.jpg" alt="Volunteers" />
              <span className="role-badge-overlay">🦸 Volunteers</span>
            </div>
            <div className="role-card-body">
              <h3>Hero Volunteers</h3>
              <p>Pick up food on your regular commute and deliver it to nearby shelters in under 30 minutes.</p>
              <Link to="/register" className="role-link">
                Join as Volunteer <FiArrowRight />
              </Link>
            </div>
          </div>

          <div className="role-card-item">
            <div className="role-image-box">
              <img src="/images/ngo-work.jpg" alt="NGOs and Shelters" />
              <span className="role-badge-overlay">🏢 NGOs & Shelters</span>
            </div>
            <div className="role-card-body">
              <h3>NGOs & Community Hubs</h3>
              <p>Receive scheduled bulk donations directly to your distribution centers and community kitchens.</p>
              <Link to="/register" className="role-link">
                Register Organization <FiArrowRight />
              </Link>
            </div>
          </div>

          <div className="role-card-item">
            <div className="role-image-box">
              <img src="/images/donate-food.jpg" alt="Household Donors" />
              <span className="role-badge-overlay">🏠 Households</span>
            </div>
            <div className="role-card-body">
              <h3>Household Donors</h3>
              <p>Celebrated a party or cooked too much? Share fresh home meals with families nearby.</p>
              <Link to="/donations" className="role-link">
                List Surplus Food <FiArrowRight />
              </Link>
            </div>
          </div>
        </div>
      </section>

      
      {/* Live Orders Carousel */}
      <LiveOrdersScroller />

      {/* 7. Call To Action Banner */}
      <section className="container">
        <div className="cta-banner">
          <div className="cta-content">
            <h2 className="cta-title">Ready to Save Your First Meal?</h2>
            <p className="cta-desc">
              Join thousands of community heroes saving delicious food and feeding families across the city every day.
            </p>
            <div className="cta-buttons">
              <Link to="/register" className="btn-cta-white">
                <FiHeart /> Join Free Today
              </Link>
              <Link to="/donations" className="btn-cta-outline-white">
                <FiMapPin /> Browse Local Food
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Floating AI Assistant */}
      <AIAssistant />
    </div>
  );
};

export default Home;
