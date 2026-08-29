import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import useGeolocation from '../../hooks/useGeolocation';
import api from '../../utils/api';
import DonationCard from '../../components/DonationCard/DonationCard';
import LiveMap from '../../components/LiveMap/LiveMap';
import DonationForm from '../../components/DonationForm/DonationForm';
import AIAssistant from '../../components/AIAssistant/AIAssistant';
import Loader from '../../components/Loader/Loader';
import { 
  FiSearch, 
  FiGrid, 
  FiMap, 
  FiPlus, 
  FiFilter, 
  FiRefreshCw, 
  FiSliders 
} from 'react-icons/fi';
import './DonationsPage.css';

const CATEGORIES = [
  { id: 'all', label: 'All Foods', emoji: '🍽️' },
  { id: 'cooked', label: 'Cooked Meals', emoji: '🍲' },
  { id: 'raw', label: 'Raw Ingredients', emoji: '🥬' },
  { id: 'packaged', label: 'Packaged Goods', emoji: '📦' },
  { id: 'bakery', label: 'Bakery', emoji: '🍞' },
  { id: 'fruits_vegetables', label: 'Produce', emoji: '🍎' },
  { id: 'beverages', label: 'Drinks', emoji: '🥤' },
  { id: 'dairy', label: 'Dairy', emoji: '🥛' },
  { id: 'mixed', label: 'Mixed', emoji: '🍱' }
];

const DonationsPage = () => {
  const { user, isAuthenticated } = useAuth();
  const { socket } = useSocket();
  const { location: userCoords } = useGeolocation();

  const [donations, setDonations] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
  const [showDonateModal, setShowDonateModal] = useState(false);

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedUrgency, setSelectedUrgency] = useState('all');
  const [sortBy, setSortBy] = useState('urgencyScore');

  useEffect(() => {
    fetchDonations();
    fetchVolunteers();
  }, [selectedCategory, sortBy]);

  // Real-time socket event listeners
  useEffect(() => {
    if (socket) {
      socket.on('donation:new', (newDonation) => {
        setDonations(prev => [newDonation, ...prev]);
      });

      socket.on('donation:claimed', ({ donationId }) => {
        setDonations(prev => 
          prev.map(d => d._id === donationId ? { ...d, status: 'claimed' } : d)
        );
      });

      socket.on('donation:status_update', ({ donationId, status }) => {
        setDonations(prev => 
          prev.map(d => d._id === donationId ? { ...d, status } : d)
        );
      });
    }

    return () => {
      if (socket) {
        socket.off('donation:new');
        socket.off('donation:claimed');
        socket.off('donation:status_update');
      }
    };
  }, [socket]);

  const fetchDonations = async () => {
    setLoading(true);
    try {
      const params = {
        sortBy,
        limit: 50
      };
      if (selectedCategory !== 'all') {
        params.foodType = selectedCategory;
      }
      if (searchTerm) {
        params.search = searchTerm;
      }
      if (userCoords?.lat && userCoords?.lng) {
        params.lat = userCoords.lat;
        params.lng = userCoords.lng;
        params.radiusKm = 30;
      }

      const res = await api.getDonations(params);
      setDonations(res.data?.donations || []);
    } catch (err) {
      console.error('Error fetching donations:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchVolunteers = async () => {
    try {
      const mapRes = await api.getMapMarkers();
      setVolunteers(mapRes.data?.volunteers || []);
      setNgos(mapRes.data?.ngos || []);
    } catch (err) {
      console.error('Error loading volunteers markers:', err);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDonations();
  };

  const handleClaimSuccess = (claimedId) => {
    setDonations(prev => 
      prev.map(d => d._id === claimedId ? { ...d, status: 'claimed' } : d)
    );
  };

  const handleDonationCreated = (newDonation) => {
    setDonations(prev => [newDonation, ...prev]);
  };

  // Client-side urgency filtering
  const displayedDonations = donations.filter(d => {
    if (selectedUrgency !== 'all' && d.urgencyLevel !== selectedUrgency) {
      return false;
    }
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      const matchTitle = d.title?.toLowerCase().includes(query);
      const matchDesc = d.description?.toLowerCase().includes(query);
      const matchCity = d.pickupAddress?.city?.toLowerCase().includes(query);
      if (!matchTitle && !matchDesc && !matchCity) return false;
    }
    return true;
  });

  return (
    <div className="donations-page">
      <div className="container">
        {/* Page Header */}
        <div className="donations-page-header">
          <div className="donations-header-text">
            <h1>Browse Available Food</h1>
            <p>Connect with local kitchens, restaurants, and neighbors sharing surplus meals</p>
          </div>

          <div className="donations-header-actions">
            <div className="view-toggle-group">
              <button 
                className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <FiGrid /> Grid View
              </button>
              <button 
                className={`view-toggle-btn ${viewMode === 'map' ? 'active' : ''}`}
                onClick={() => setViewMode('map')}
              >
                <FiMap /> Map View
              </button>
            </div>

            {isAuthenticated && (user?.role === 'donor' || user?.role === 'restaurant') && (
              <button 
                className="btn-primary"
                onClick={() => setShowDonateModal(true)}
              >
                <FiPlus /> Donate Food
              </button>
            )}
          </div>
        </div>

        {/* Filters Toolbar */}
        <div className="donations-filter-toolbar">
          <form onSubmit={handleSearchSubmit} className="filter-top-row">
            <div className="search-input-box">
              <FiSearch className="search-input-icon" />
              <input 
                type="text" 
                placeholder="Search food by title, ingredients, or city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="filter-select-group">
              <select 
                className="filter-select"
                value={selectedUrgency}
                onChange={(e) => setSelectedUrgency(e.target.value)}
              >
                <option value="all">⚡ All Urgencies</option>
                <option value="critical">🔴 Critical (&lt;1h)</option>
                <option value="high">🟠 High (1-3h)</option>
                <option value="medium">🟡 Medium (3-12h)</option>
                <option value="low">🟢 Low (12h+)</option>
              </select>

              <select 
                className="filter-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="urgencyScore">🔥 Most Urgent</option>
                <option value="expiring">⏰ Expiring Soon</option>
                <option value="newest">✨ Newest First</option>
                <option value="servings">📦 Most Servings</option>
              </select>
            </div>
          </form>

          {/* Category Chips */}
          <div className="filter-categories-strip">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                className={`category-chip-btn ${selectedCategory === cat.id ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content Section */}
        {loading ? (
          <Loader />
        ) : viewMode === 'map' ? (
          <div style={{ marginTop: '20px' }}>
            <LiveMap 
              donations={displayedDonations}
              volunteers={volunteers}
              ngos={ngos}
              onClaimSuccess={handleClaimSuccess}
            />
          </div>
        ) : (
          <>
            <div className="donations-results-header">
              <span>Showing <strong>{displayedDonations.length}</strong> available donations</span>
              <button 
                className="category-chip-btn" 
                style={{ padding: '4px 12px', fontSize: '0.8rem' }}
                onClick={fetchDonations}
              >
                <FiRefreshCw /> Refresh List
              </button>
            </div>

            {displayedDonations.length === 0 ? (
              <div className="empty-donations-state">
                <span className="empty-state-emoji">🥗</span>
                <h3>No Food Listings Found</h3>
                <p>There are no donations matching your current filters. Try changing filters or check back shortly!</p>
                {isAuthenticated && (
                  <button className="btn-primary" onClick={() => setShowDonateModal(true)}>
                    <FiPlus /> Be the First to Donate
                  </button>
                )}
              </div>
            ) : (
              <div className="donations-grid-layout">
                {displayedDonations.map(donation => (
                  <DonationCard 
                    key={donation._id} 
                    donation={donation} 
                    onClaimed={handleClaimSuccess}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Donation Form Modal */}
        {showDonateModal && (
          <DonationForm 
            onClose={() => setShowDonateModal(false)}
            onCreated={handleDonationCreated}
          />
        )}

        {/* Floating AI Assistant */}
        <AIAssistant />
      </div>
    </div>
  );
};

export default DonationsPage;
