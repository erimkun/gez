import React, { useEffect } from 'react';
import { useVenueStore } from './stores/venueStore';
import { getCurrentLocation } from './utils/geolocation';
import MapContainer from './components/Map/MapContainer';
import CategoryPanel from './components/Panels/CategoryPanel';
import LoadingSpinner from './components/UI/LoadingSpinner';
import ErrorBoundary from './components/UI/ErrorBoundary';
import type { Venue } from './types/venue';

function App() {
  const { 
    setVenues, 
    setUserLocation, 
    setLoading, 
    setError, 
    isLoading,
    error 
  } = useVenueStore();

  useEffect(() => {
    const initializeApp = async () => {
      setLoading(true);
      
      try {
        // Kullanıcı konumunu al
        const location = await getCurrentLocation();
        setUserLocation(location);

        // Venue verilerini yükle
        const venueData = await loadVenueData();
        setVenues(venueData);
        
      } catch (err) {
        console.error('App initialization error:', err);
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    initializeApp();
  }, [setVenues, setUserLocation, setLoading, setError]);

  const loadVenueData = async (): Promise<Venue[]> => {
    try {
      const categories = ['eglence', 'kultur-sanat', 'yemek', 'doga'];
      const allVenues: Venue[] = [];

      for (const category of categories) {
        try {
          const response = await fetch(`/data/${category}.json`);
          if (response.ok) {
            const data = await response.json();
            const venues = Array.isArray(data) ? data : [data];
            allVenues.push(...venues);
          }
        } catch (err) {
          console.warn(`${category}.json yüklenemedi:`, err);
        }
      }

      return allVenues;
    } catch (error) {
      console.error('Venue data loading error:', error);
      return [];
    }
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <ErrorBoundary>
      <div className="relative h-screen w-screen overflow-hidden bg-gray-900">
        {/* Hata mesajı */}
        {error && (
          <div className="absolute top-4 left-4 right-4 z-50 glass p-4 rounded-lg text-red-600 text-sm">
            {error}
          </div>
        )}

        {/* Ana harita */}
        <MapContainer />

        {/* Kategori paneli */}
        <CategoryPanel />
      </div>
    </ErrorBoundary>
  );
}

export default App;