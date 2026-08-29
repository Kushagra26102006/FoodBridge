export const formatTimeAgo = (date) => {
  const now = new Date();
  const diff = now - new Date(date);
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
};

export const formatTimeLeft = (expiresAt) => {
  const now = new Date();
  const expires = new Date(expiresAt);
  const diff = expires - now;

  if (diff <= 0) return 'Expired';

  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);

  if (hours > 24) return `${Math.floor(hours / 24)}d ${hours % 24}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
};

export const getUrgencyColor = (level) => {
  switch (level) {
    case 'critical': return '#FF4D6D';
    case 'high': return '#FF6B35';
    case 'medium': return '#F7931E';
    case 'low': return '#06D6A0';
    default: return '#8888A0';
  }
};

export const getUrgencyBg = (level) => {
  switch (level) {
    case 'critical': return 'linear-gradient(135deg, #FF4D6D, #C9184A)';
    case 'high': return 'linear-gradient(135deg, #FF6B35, #E85D26)';
    case 'medium': return 'linear-gradient(135deg, #F7931E, #E8850F)';
    case 'low': return 'linear-gradient(135deg, #06D6A0, #00A676)';
    default: return 'linear-gradient(135deg, #888, #666)';
  }
};

export const getFoodTypeEmoji = (type) => {
  const emojis = {
    cooked: '🍲',
    raw: '🥬',
    packaged: '📦',
    beverages: '🥤',
    bakery: '🍞',
    fruits_vegetables: '🍎',
    dairy: '🥛',
    mixed: '🍽️'
  };
  return emojis[type] || '🍕';
};

export const getFoodTypeLabel = (type) => {
  const labels = {
    cooked: 'Cooked Meals',
    raw: 'Raw Ingredients',
    packaged: 'Packaged Food',
    beverages: 'Beverages',
    bakery: 'Bakery Items',
    fruits_vegetables: 'Fruits & Vegetables',
    dairy: 'Dairy Products',
    mixed: 'Mixed Items'
  };
  return labels[type] || type;
};

export const getRoleIcon = (role) => {
  const icons = {
    donor: '🏠',
    volunteer: '🦸',
    ngo: '🏢',
    restaurant: '🍽️'
  };
  return icons[role] || '👤';
};

export const getRoleLabel = (role) => {
  const labels = {
    donor: 'Household Donor',
    volunteer: 'Volunteer',
    ngo: 'NGO / Organization',
    restaurant: 'Restaurant'
  };
  return labels[role] || role;
};

export const truncateText = (text, maxLength = 100) => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};
// Reverse Geocode helper: Converts GPS (lat, lng) to actual address, city, state, zip
export const reverseGeocode = async (lat, lng) => {
  if (!lat || !lng) return null;
  
  // Method 1: OpenStreetMap Nominatim
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
      headers: { 'Accept-Language': 'en' }
    });
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const street = addr.road || addr.suburb || addr.neighbourhood || addr.amenity || addr.residential || '';
      const city = addr.city || addr.town || addr.village || addr.county || addr.state_district || addr.suburb || 'Delhi';
      const state = addr.state || 'Delhi';
      const zipCode = addr.postcode || '110001';
      return { street, city, state, zipCode, displayName: data.display_name };
    }
  } catch (e) {
    console.warn('Nominatim reverse geocode failed, trying fallback...', e);
  }

  // Method 2: BigDataCloud free client reverse geocoding
  try {
    const bdcRes = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
    if (bdcRes.ok) {
      const bdc = await bdcRes.json();
      const street = bdc.locality || '';
      const city = bdc.city || bdc.locality || bdc.principalSubdivision || 'Delhi';
      const state = bdc.principalSubdivision || 'Delhi';
      const zipCode = bdc.postcode || '110001';
      return { street, city, state, zipCode, displayName: `${street}, ${city}, ${state}` };
    }
  } catch (err) {
    console.error('All reverse geocoding attempts failed:', err);
  }

  return null;
};
