import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { FiPhone, FiStar, FiPackage, FiShield, FiExternalLink, FiMapPin } from 'react-icons/fi';
import './FrequentNGOList.css';

const FrequentNGOList = () => {
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFrequentNGOs();
  }, []);

  const fetchFrequentNGOs = async () => {
    setLoading(true);
    try {
      const res = await api.getFrequentNGOs();
      if (res.success && res.data) {
        setNgos(res.data.ngos || []);
      }
    } catch (err) {
      console.error('Error loading frequent NGOs:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="frequent-ngos-loading">Loading top verified community partners...</div>;
  }

  if (ngos.length === 0) {
    return null;
  }

  return (
    <div className="frequent-ngos-section">
      <div className="frequent-ngos-header">
        <div>
          <h3>
            <FiShield className="shield-icon-green" /> Top Food-Rescuing NGOs & Shelters
          </h3>
          <p>Direct contacts for verified community organizations with the highest rescue frequency</p>
        </div>
        <span className="partner-count-tag">{ngos.length} Verified Partners</span>
      </div>

      <div className="frequent-ngos-grid">
        {ngos.map((ngo, idx) => (
          <div key={ngo._id} className="ngo-partner-card">
            <div className="partner-rank-badge">#{idx + 1}</div>

            <div className="ngo-main-details">
              <div className="ngo-avatar-circle">
                {ngo.organization?.charAt(0) || ngo.name?.charAt(0) || '🏢'}
              </div>
              <div>
                <h4 className="ngo-org-title">{ngo.organization || ngo.name}</h4>
                <span className="ngo-city-tag">
                  <FiMapPin /> {ngo.city || 'Delhi NCR'}
                </span>
              </div>
            </div>

            <div className="ngo-stats-pills">
              <div className="stat-pill">
                <FiPackage />
                <span><strong>{ngo.ordersReceivedCount}</strong> Rescues</span>
              </div>
              <div className="stat-pill rating-pill">
                <FiStar />
                <span><strong>{(ngo.averageRating || 5.0).toFixed(1)}</strong> ({ngo.ratingsCount || 0})</span>
              </div>
            </div>

            <div className="ngo-card-actions">
              <a 
                href={`tel:${ngo.phone || '+919876543212'}`} 
                className="btn-call-ngo"
              >
                <FiPhone /> Call {ngo.phone || 'Direct Contact'}
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FrequentNGOList;
