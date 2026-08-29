import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { 
  getUrgencyColor, 
  getFoodTypeEmoji, 
  getFoodTypeLabel, 
  formatTimeLeft 
} from '../../utils/helpers';
import { useAuth } from '../../context/AuthContext';
import useGeolocation from '../../hooks/useGeolocation';
import ClaimModal from '../ClaimModal/ClaimModal';
import { 
  FiNavigation, 
  FiMapPin, 
  FiClock, 
  FiUsers, 
  FiPhone, 
  FiShield, 
  FiStar, 
  FiCompass, 
  FiExternalLink
} from 'react-icons/fi';
import './LiveMap.css';

// Component to handle map centering programmatically
const ChangeMapView = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, zoom || map.getZoom());
    }
  }, [center, zoom, map]);
  return null;
};

// Create custom colored divIcon for donations
const createDonationIcon = (urgency, foodType) => {
  const color = getUrgencyColor(urgency);
  const emoji = getFoodTypeEmoji(foodType);
  const pulseClass = urgency === 'critical' ? 'pulse-critical' : urgency === 'high' ? 'pulse-high' : '';

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div class="custom-pin ${pulseClass}" style="
        background: ${color};
        width: 38px;
        height: 38px;
        font-size: 19px;
        border: 2.5px solid #ffffff;
        box-shadow: 0 4px 14px ${color}80;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        position: relative;
      ">
        <span>${emoji}</span>
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -22]
  });
};

// Custom Dedicated NGO Location Pin Symbol
const createNgoIcon = () => {
  return L.divIcon({
    className: 'custom-ngo-map-pin-wrapper',
    html: `
      <div class="ngo-map-pin-container">
        <div class="ngo-pin-bubble">
          <span class="ngo-pin-icon">🏢</span>
          <span class="ngo-pin-label">NGO</span>
        </div>
        <div class="ngo-pin-point"></div>
        <div class="ngo-pulse-radar"></div>
      </div>
    `,
    iconSize: [44, 50],
    iconAnchor: [22, 48],
    popupAnchor: [0, -50]
  });
};

// Custom Volunteer Marker
const createVolunteerIcon = () => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div class="custom-pin" style="
        background: #00B4D8;
        width: 34px;
        height: 34px;
        font-size: 16px;
        border: 2px solid #ffffff;
        box-shadow: 0 3px 10px rgba(0, 180, 216, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
      ">
        <span>🦸</span>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -20]
  });
};

// User GPS Beacon
const userGpsIcon = L.divIcon({
  className: 'user-gps-marker-wrapper',
  html: '<div class="user-gps-marker"><div class="user-gps-radar-ring"></div></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11]
});

const LiveMap = ({ donations = [], volunteers = [], ngos = [], onClaimSuccess }) => {
  const { user } = useAuth();
  const { location: userCoords } = useGeolocation();
  const [selectedCategory, setSelectedCategory] = useState('all'); // 'all' | 'food' | 'ngos'
  const [selectedUrgency, setSelectedUrgency] = useState('all');
  const [activeClaimDonation, setActiveClaimDonation] = useState(null);
  const [mapCenter, setMapCenter] = useState([28.6139, 77.2090]); // Default Delhi
  const [zoomLevel, setZoomLevel] = useState(13);
  const [gpsDetected, setGpsDetected] = useState(false);

  const allNgos = ngos.length > 0 
    ? ngos 
    : volunteers.filter(v => v.role === 'ngo');

  const regularVolunteers = volunteers.filter(v => v.role === 'volunteer');

  useEffect(() => {
    if (userCoords && userCoords.lat && userCoords.lng) {
      setMapCenter([userCoords.lat, userCoords.lng]);
      setZoomLevel(14);
      setGpsDetected(true);
    } else if (donations.length > 0 && donations[0].location?.coordinates) {
      setMapCenter([
        donations[0].location.coordinates[1],
        donations[0].location.coordinates[0]
      ]);
    }
  }, [userCoords, donations]);

  const filteredDonations = donations.filter(d => {
    if (selectedCategory === 'ngos') return false;
    if (selectedUrgency === 'all') return true;
    return d.urgencyLevel === selectedUrgency;
  });

  const shouldShowNgos = selectedCategory === 'all' || selectedCategory === 'ngos';
  const shouldShowVolunteers = selectedCategory === 'all';

  const handleRecenter = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setMapCenter([pos.coords.latitude, pos.coords.longitude]);
          setZoomLevel(15);
          setGpsDetected(true);
        },
        (err) => {
          if (userCoords) {
            setMapCenter([userCoords.lat, userCoords.lng]);
            setZoomLevel(15);
            setGpsDetected(true);
          }
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else if (userCoords) {
      setMapCenter([userCoords.lat, userCoords.lng]);
      setZoomLevel(15);
      setGpsDetected(true);
    }
  };

  return (
    <div className="live-map-container">
      {/* Non-overlapping structured top control bar */}
      <div className="map-toolbar-header">
        <div className="map-filter-pills">
          <button 
            className={`map-filter-btn ${selectedCategory === 'all' ? 'active' : ''}`}
            onClick={() => { setSelectedCategory('all'); setSelectedUrgency('all'); }}
          >
            All Live Pins ({donations.length + allNgos.length})
          </button>
          
          <button 
            className={`map-filter-btn ngo-filter-btn ${selectedCategory === 'ngos' ? 'active' : ''}`}
            onClick={() => setSelectedCategory('ngos')}
          >
            🏢 Nearby NGOs ({allNgos.length})
          </button>

          <button 
            className={`map-filter-btn ${selectedCategory === 'food' ? 'active' : ''}`}
            onClick={() => setSelectedCategory('food')}
          >
            🍲 Food Donations ({donations.length})
          </button>
        </div>

        <div className="map-controls-group">
          <button className="map-control-btn btn-gps-detect" onClick={handleRecenter}>
            <FiNavigation /> {gpsDetected ? 'GPS Active 📍' : 'Detect My Location'}
          </button>
        </div>
      </div>

      {/* GPS Status Banner */}
      {gpsDetected && (
        <div className="gps-live-banner">
          <span>
            📍 <strong>Live GPS Synced:</strong> Showing <strong>{allNgos.length} verified NGOs</strong> and <strong>{donations.length} available meals</strong> near your area
          </span>
        </div>
      )}

      {/* Map Canvas */}
      <div className="map-wrapper">
        <MapContainer
          center={mapCenter}
          zoom={zoomLevel}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <ChangeMapView center={mapCenter} zoom={zoomLevel} />
          
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* User Location Marker & Accuracy Circle */}
          {userCoords && (
            <>
              <Marker position={[userCoords.lat, userCoords.lng]} icon={userGpsIcon}>
                <Popup>
                  <div style={{ padding: '6px', textAlign: 'center', fontWeight: 'bold' }}>
                    📍 Your Live GPS Location
                  </div>
                </Popup>
              </Marker>
              <Circle
                center={[userCoords.lat, userCoords.lng]}
                radius={2500}
                pathOptions={{ 
                  color: '#7B2FF7', 
                  fillColor: '#7B2FF7', 
                  fillOpacity: 0.08, 
                  weight: 1.5,
                  dashArray: '4, 8' 
                }}
              />
            </>
          )}

          {/* 🏢 REGISTERED NEARBY NGO LOCATION PINS */}
          {shouldShowNgos && allNgos.map((ngo, idx) => {
            const coords = ngo.location?.coordinates;
            if (!coords || (coords[0] === 0 && coords[1] === 0)) return null;
            const lat = coords[1];
            const lng = coords[0];

            return (
              <Marker
                key={ngo._id || `ngo-${idx}`}
                position={[lat, lng]}
                icon={createNgoIcon()}
              >
                <Popup>
                  <div className="map-ngo-popup-card">
                    <div className="ngo-popup-header">
                      <span className="ngo-badge-pill">
                        <FiShield /> Verified NGO Partner
                      </span>
                      {ngo.averageRating && (
                        <span className="ngo-popup-rating">
                          <FiStar /> {(ngo.averageRating || 5.0).toFixed(1)}
                        </span>
                      )}
                    </div>

                    <h4 className="ngo-popup-title">
                      {ngo.organization || ngo.name}
                    </h4>

                    <div className="ngo-popup-address">
                      <FiMapPin /> {ngo.address?.street ? `${ngo.address.street}, ` : ''}{ngo.address?.city || ngo.city || 'Delhi NCR'}
                    </div>

                    {ngo.distanceKm && (
                      <div className="ngo-distance-badge">
                        <FiCompass /> <strong>{ngo.distanceKm} km</strong> away from your GPS
                      </div>
                    )}

                    <div className="ngo-popup-actions">
                      <a 
                        href={`tel:${ngo.phone || '+919876543212'}`} 
                        className="btn-ngo-call-popup"
                      >
                        <FiPhone /> Call NGO
                      </a>
                      <a 
                        href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="btn-ngo-directions-popup"
                      >
                        <FiExternalLink /> Directions
                      </a>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* 🍲 Food Donations Markers */}
          {filteredDonations.map((donation) => {
            const coords = donation.location?.coordinates;
            if (!coords || coords.length < 2) return null;
            const lat = coords[1];
            const lng = coords[0];

            return (
              <Marker
                key={donation._id}
                position={[lat, lng]}
                icon={createDonationIcon(donation.urgencyLevel, donation.foodType)}
              >
                <Popup>
                  <div className="map-popup-card">
                    <div className="map-popup-header">
                      <span 
                        className="popup-urgency"
                        style={{ background: getUrgencyColor(donation.urgencyLevel) }}
                      >
                        {donation.urgencyLevel}
                      </span>
                      <span style={{ fontSize: '0.85rem' }}>
                        {getFoodTypeEmoji(donation.foodType)} {getFoodTypeLabel(donation.foodType)}
                      </span>
                    </div>

                    <h4 className="popup-title">{donation.title}</h4>

                    <div className="popup-meta">
                      <div className="popup-meta-item">
                        <FiUsers /> {donation.servings} Servings
                      </div>
                      <div className="popup-meta-item">
                        <FiClock /> {formatTimeLeft(donation.expiresAt)}
                      </div>
                    </div>

                    {donation.status === 'available' && formatTimeLeft(donation.expiresAt) !== 'Expired' ? (
                      (user?.role === 'volunteer' || user?.role === 'ngo') ? (
                        <button 
                          className="popup-btn-claim"
                          onClick={() => setActiveClaimDonation(donation)}
                        >
                          🤝 Claim Donation
                        </button>
                      ) : user ? (
                        <div style={{ 
                          textAlign: 'center', 
                          fontSize: '0.78rem', 
                          fontWeight: '600', 
                          color: '#00A676',
                          background: '#E6FBF5',
                          padding: '6px',
                          borderRadius: '8px'
                        }}>
                          🟢 Open for Volunteers & NGOs
                        </div>
                      ) : (
                        <div style={{ 
                          textAlign: 'center', 
                          fontSize: '0.78rem', 
                          fontWeight: '600', 
                          color: '#888',
                          padding: '6px'
                        }}>
                          Sign in as Rescuer to Claim
                        </div>
                      )
                    ) : (
                      <div style={{ 
                        textAlign: 'center', 
                        fontSize: '0.8rem', 
                        fontWeight: 'bold', 
                        color: '#888',
                        padding: '6px'
                      }}>
                        {donation.status === 'claimed' ? '🔒 Claimed' : 'Not Available'}
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* 🦸 Volunteer Rescuers Markers */}
          {shouldShowVolunteers && regularVolunteers.map((vol, idx) => {
            const coords = vol.location?.coordinates;
            if (!coords || (coords[0] === 0 && coords[1] === 0)) return null;

            return (
              <Marker
                key={vol._id || `vol-${idx}`}
                position={[coords[1], coords[0]]}
                icon={createVolunteerIcon()}
              >
                <Popup>
                  <div style={{ padding: '8px', textAlign: 'center' }}>
                    <strong style={{ display: 'block', fontSize: '0.95rem' }}>{vol.name}</strong>
                    <span style={{ fontSize: '0.8rem', color: '#00B4D8', fontWeight: '700' }}>
                      🦸 Active Volunteer Rescuer
                    </span>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Map Legend */}
      <div className="map-legend">
        <div className="legend-item">
          <span className="legend-ngo-pin-preview">🏢</span>
          <strong>Registered NGO</strong>
        </div>
        <div className="legend-item">
          <span className="legend-dot critical"></span>
          <span>&lt;1h Critical</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot high"></span>
          <span>1-3h High</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot medium"></span>
          <span>3-12h Fresh</span>
        </div>
      </div>

      {activeClaimDonation && (
        <ClaimModal
          donation={activeClaimDonation}
          onClose={() => setActiveClaimDonation(null)}
          onClaimed={(id) => {
            onClaimSuccess && onClaimSuccess(id);
            setActiveClaimDonation(null);
          }}
        />
      )}
    </div>
  );
};

export default LiveMap;
