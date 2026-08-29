import { useState, useEffect } from 'react';

const useGeolocation = () => {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      setLoading(false);
      return;
    }

    const success = (position) => {
      setLocation({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy
      });
      setLoading(false);
    };

    const fail = (err) => {
      setError(err.message);
      setLoading(false);
      // Default to Delhi, India coordinates
      setLocation({
        lat: 28.6139,
        lng: 77.2090,
        accuracy: 0
      });
    };

    navigator.geolocation.getCurrentPosition(success, fail, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000
    });
  }, []);

  return { location, error, loading };
};

export default useGeolocation;