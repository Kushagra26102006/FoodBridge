import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import useGeolocation from '../../hooks/useGeolocation';
import { reverseGeocode } from '../../utils/helpers';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { 
  FiX, 
  FiPackage, 
  FiClock, 
  FiMapPin, 
  FiPhone, 
  FiInfo, 
  FiUploadCloud, 
  FiTrash2, 
  FiCheckCircle, 
  FiNavigation,
  FiThermometer
} from 'react-icons/fi';
import { MdOutlineFastfood } from 'react-icons/md';
import './DonationForm.css';

const FOOD_TYPES = [
  { value: 'cooked', label: 'Cooked Meals', emoji: '🍲' },
  { value: 'raw', label: 'Raw Produce', emoji: '🥬' },
  { value: 'packaged', label: 'Packaged Food', emoji: '📦' },
  { value: 'bakery', label: 'Bakery Items', emoji: '🍞' },
  { value: 'fruits_vegetables', label: 'Fruits & Veggies', emoji: '🍎' },
  { value: 'beverages', label: 'Beverages', emoji: '🥤' },
  { value: 'dairy', label: 'Dairy', emoji: '🥛' },
  { value: 'mixed', label: 'Mixed Items', emoji: '🍽️' }
];

const DonationForm = ({ onClose, onCreated }) => {
  const { user } = useAuth();
  const { location: geoCoords } = useGeolocation();

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    foodType: 'cooked',
    quantityAmount: '',
    quantityUnit: 'plates',
    servings: '',
    expiryHoursPreset: '4',
    customExpiresAt: '',
    temperature: 'room_temperature',
    street: user?.address?.street || '',
    city: user?.address?.city || 'Delhi',
    state: user?.address?.state || 'Delhi',
    zipCode: user?.address?.zipCode || '110001',
    landmark: '',
    contactPhone: user?.phone || '',
    specialInstructions: '',
    lat: user?.location?.coordinates?.[1] || 28.6139,
    lng: user?.location?.coordinates?.[0] || 77.2090,
    isVegetarian: true,
    isVegan: false,
    isHalal: false,
    isGlutenFree: false
  });

  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  // Auto-detect GPS when available
  useEffect(() => {
    if (geoCoords && geoCoords.lat && geoCoords.lng) {
      setFormData(prev => ({
        ...prev,
        lat: geoCoords.lat,
        lng: geoCoords.lng
      }));
    }
  }, [geoCoords]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + images.length > 5) {
      toast.error('You can upload up to 5 images.');
      return;
    }
    setImages(prev => [...prev, ...files]);

    const newPreviews = files.map(file => URL.createObjectURL(file));
    setImagePreviews(prev => [...prev, ...newPreviews]);
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const applyGpsLocation = async () => {
    toast.loading('Detecting GPS & autofilling address...', { id: 'donation-gps' });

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
          toast.dismiss('donation-gps');
          toast.success();
        } else {
          setFormData(prev => ({ ...prev, lat, lng }));
          toast.dismiss('donation-gps');
          toast.success('📍 Live GPS coordinates synced!');
        }
      } catch (err) {
        setFormData(prev => ({ ...prev, lat, lng }));
        toast.dismiss('donation-gps');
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
            toast.dismiss('donation-gps');
            toast.error('Unable to fetch live coordinates.');
          }
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else if (geoCoords?.lat && geoCoords?.lng) {
      await applyAddress(geoCoords.lat, geoCoords.lng);
    } else {
      toast.dismiss('donation-gps');
      toast.error('Geolocation is not supported.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title || !formData.description || !formData.servings || !formData.contactPhone) {
      toast.error('Please fill in all required fields.');
      return;
    }

    // Calculate expiration timestamp
    let expiresAt;
    if (formData.customExpiresAt) {
      expiresAt = new Date(formData.customExpiresAt).toISOString();
    } else {
      const hours = parseInt(formData.expiryHoursPreset) || 4;
      expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    }

    setLoading(true);

    try {
      const data = new FormData();
      data.append('title', formData.title);
      data.append('description', formData.description);
      data.append('foodType', formData.foodType);
      data.append('servings', Number(formData.servings));
      data.append('expiresAt', expiresAt);
      data.append('temperature', formData.temperature);
      data.append('contactPhone', formData.contactPhone);
      data.append('specialInstructions', formData.specialInstructions);

      // Nested Objects
      data.append('quantity[amount]', Number(formData.quantityAmount) || Number(formData.servings));
      data.append('quantity[unit]', formData.quantityUnit);

      data.append('pickupAddress[street]', formData.street || 'Address Line');
      data.append('pickupAddress[city]', formData.city || 'City');
      data.append('pickupAddress[state]', formData.state || 'State');
      data.append('pickupAddress[zipCode]', formData.zipCode || '000000');
      data.append('pickupAddress[landmark]', formData.landmark || '');

      data.append('location[type]', 'Point');
      data.append('location[coordinates][0]', Number(formData.lng) || 77.2090);
      data.append('location[coordinates][1]', Number(formData.lat) || 28.6139);

      data.append('dietaryInfo[isVegetarian]', formData.isVegetarian);
      data.append('dietaryInfo[isVegan]', formData.isVegan);
      data.append('dietaryInfo[isHalal]', formData.isHalal);
      data.append('dietaryInfo[isGlutenFree]', formData.isGlutenFree);

      // Append image files
      images.forEach(img => {
        data.append('images', img);
      });

      const res = await api.createDonation(data);
      toast.success('🎉 Food donation listed! Volunteers nearby have been alerted.');
      if (onCreated) {
        onCreated(res.data.donation);
      }
      onClose();
    } catch (error) {
      toast.error(error.message || 'Failed to list donation. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="donation-form-overlay" onClick={onClose}>
      <div className="donation-form-card" onClick={e => e.stopPropagation()}>
        <div className="form-header">
          <div className="form-header-title">
            <div className="form-header-icon">
              <MdOutlineFastfood />
            </div>
            <div>
              <h2>Donate Surplus Food</h2>
              <p>Rescue delicious meals and nourish someone in need today</p>
            </div>
          </div>
          <button className="form-close-btn" onClick={onClose} aria-label="Close modal">
            <FiX />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="donation-form-body">
          {/* 1. Food Details */}
          <div>
            <h3 className="form-section-title">
              <FiPackage /> 1. Food Information
            </h3>
            
            <div className="form-field" style={{ marginBottom: '16px' }}>
              <label>Food Title *</label>
              <input 
                type="text" 
                name="title"
                placeholder="e.g., 25 Portions of Fresh Vegetable Biryani & Raita"
                value={formData.title}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-field" style={{ marginBottom: '16px' }}>
              <label>Category *</label>
              <div className="food-type-grid">
                {FOOD_TYPES.map(ft => (
                  <div
                    key={ft.value}
                    className={`food-type-chip ${formData.foodType === ft.value ? 'selected' : ''}`}
                    onClick={() => setFormData(prev => ({ ...prev, foodType: ft.value }))}
                  >
                    <span className="chip-emoji">{ft.emoji}</span>
                    <span className="chip-label">{ft.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-field" style={{ marginBottom: '16px' }}>
              <label>Description & Contents *</label>
              <textarea 
                name="description"
                rows={3}
                placeholder="Describe the meal, ingredients, packaging condition, and when it was prepared..."
                value={formData.description}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-grid-3">
              <div className="form-field">
                <label>Total Servings *</label>
                <input 
                  type="number"
                  name="servings"
                  min="1"
                  placeholder="e.g., 25"
                  value={formData.servings}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-field">
                <label>Quantity Amount</label>
                <input 
                  type="number"
                  name="quantityAmount"
                  min="1"
                  placeholder="e.g., 10"
                  value={formData.quantityAmount}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-field">
                <label>Unit</label>
                <select 
                  name="quantityUnit"
                  value={formData.quantityUnit}
                  onChange={handleInputChange}
                >
                  <option value="plates">Plates</option>
                  <option value="kg">Kilograms (kg)</option>
                  <option value="boxes">Boxes</option>
                  <option value="liters">Liters</option>
                  <option value="packets">Packets</option>
                  <option value="pieces">Pieces</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. Timing & Storage */}
          <div>
            <h3 className="form-section-title">
              <FiClock /> 2. Expiry & Storage
            </h3>

            <div className="form-grid-2">
              <div className="form-field">
                <label>Available For (Duration)</label>
                <div className="expiry-presets">
                  {['2', '4', '8', '12', '24'].map(hours => (
                    <button
                      key={hours}
                      type="button"
                      className={`preset-btn ${formData.expiryHoursPreset === hours && !formData.customExpiresAt ? 'active' : ''}`}
                      onClick={() => setFormData(prev => ({ ...prev, expiryHoursPreset: hours, customExpiresAt: '' }))}
                    >
                      {hours} Hours
                    </button>
                  ))}
                </div>
                <input 
                  type="datetime-local"
                  name="customExpiresAt"
                  value={formData.customExpiresAt}
                  onChange={handleInputChange}
                  min={new Date().toISOString().slice(0, 16)}
                  placeholder="Or pick exact time"
                />
              </div>

              <div className="form-field">
                <label><FiThermometer /> Current Temperature / Storage</label>
                <select 
                  name="temperature"
                  value={formData.temperature}
                  onChange={handleInputChange}
                >
                  <option value="room_temperature">Room Temperature</option>
                  <option value="hot">Hot (Ready to Eat)</option>
                  <option value="cold">Refrigerated / Cold</option>
                  <option value="frozen">Frozen</option>
                </select>

                <div style={{ marginTop: '12px' }}>
                  <label style={{ marginBottom: '8px' }}>Dietary Tags</label>
                  <div className="dietary-options-grid">
                    <label className={`dietary-check-item ${formData.isVegetarian ? 'active' : ''}`}>
                      <input 
                        type="checkbox" 
                        name="isVegetarian"
                        checked={formData.isVegetarian}
                        onChange={handleInputChange}
                      />
                      🌱 Vegetarian
                    </label>
                    <label className={`dietary-check-item ${formData.isVegan ? 'active' : ''}`}>
                      <input 
                        type="checkbox" 
                        name="isVegan"
                        checked={formData.isVegan}
                        onChange={handleInputChange}
                      />
                      🥑 Vegan
                    </label>
                    <label className={`dietary-check-item ${formData.isHalal ? 'active' : ''}`}>
                      <input 
                        type="checkbox" 
                        name="isHalal"
                        checked={formData.isHalal}
                        onChange={handleInputChange}
                      />
                      ✨ Halal
                    </label>
                    <label className={`dietary-check-item ${formData.isGlutenFree ? 'active' : ''}`}>
                      <input 
                        type="checkbox" 
                        name="isGlutenFree"
                        checked={formData.isGlutenFree}
                        onChange={handleInputChange}
                      />
                      🌾 Gluten Free
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Pickup Location */}
          <div>
            <h3 className="form-section-title">
              <FiMapPin /> 3. Pickup Location & Contact
            </h3>

            <button type="button" className="gps-detect-btn" onClick={applyGpsLocation}>
              <FiNavigation /> Auto-Detect Current GPS Coordinates
            </button>

            <div className="form-grid-2" style={{ marginBottom: '14px' }}>
              <div className="form-field">
                <label>Street Address *</label>
                <input 
                  type="text"
                  name="street"
                  placeholder="e.g., 42 Connaught Circle"
                  value={formData.street}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-field">
                <label>Landmark (Optional)</label>
                <input 
                  type="text"
                  name="landmark"
                  placeholder="e.g., Near Metro Gate #3"
                  value={formData.landmark}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="form-grid-3" style={{ marginBottom: '14px' }}>
              <div className="form-field">
                <label>City *</label>
                <input 
                  type="text"
                  name="city"
                  placeholder="City"
                  value={formData.city}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-field">
                <label>State *</label>
                <input 
                  type="text"
                  name="state"
                  placeholder="State"
                  value={formData.state}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-field">
                <label>PIN / Zip Code *</label>
                <input 
                  type="text"
                  name="zipCode"
                  placeholder="Zip Code"
                  value={formData.zipCode}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label><FiPhone /> Contact Phone *</label>
                <input 
                  type="tel"
                  name="contactPhone"
                  placeholder="+91 98765 43210"
                  value={formData.contactPhone}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-field">
                <label>Special Instructions</label>
                <input 
                  type="text"
                  name="specialInstructions"
                  placeholder="e.g., Ring bell twice, entrance at rear door"
                  value={formData.specialInstructions}
                  onChange={handleInputChange}
                />
              </div>
            </div>
          </div>

          {/* 4. Photos */}
          <div>
            <h3 className="form-section-title">
              <FiUploadCloud /> 4. Food Photos (Optional)
            </h3>

            <label className="image-upload-box">
              <input 
                type="file" 
                multiple 
                accept="image/*" 
                onChange={handleImageChange}
              />
              <div className="upload-icon">📸</div>
              <p className="upload-text">Click to upload photos of the food</p>
              <p className="upload-subtext">Clear photos increase pickup speed by 60% (Max 5 images)</p>
            </label>

            {imagePreviews.length > 0 && (
              <div className="image-preview-strip">
                {imagePreviews.map((src, i) => (
                  <div key={i} className="preview-thumb">
                    <img src={src} alt={`Preview ${i + 1}`} />
                    <button 
                      type="button" 
                      className="remove-thumb-btn"
                      onClick={() => removeImage(i)}
                      aria-label="Remove image"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="form-footer">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-submit-donation" disabled={loading}>
              {loading ? '⏳ Publishing Donation...' : '🚀 Publish Donation & Notify Rescuers'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DonationForm;
