import { useEffect, useState } from 'react';
import { useVenueStore } from './stores/venueStore';
import { getCurrentLocation } from './utils/geolocation';
import MapContainer from './components/Map/MapContainer';
import CategoryPanel from './components/Panels/CategoryPanel';
import LoadingSpinner from './components/UI/LoadingSpinner';
import ErrorBoundary from './components/UI/ErrorBoundary';
import Splash from './components/Splash/Splash';
import type { Venue } from './types/venue';
import { getCachedVenues, setCachedVenues } from './utils/cache';

function App() {
  const {
    setVenues,
    setUserLocation,
    setLoading,
    setError,
    isLoading,
    error
  } = useVenueStore();
  const [showWelcome, setShowWelcome] = useState(true);
  const [stage, setStage] = useState<'init'|'splash'|'map'>('init');

  useEffect(() => {
    const initializeApp = async () => {
      setLoading(true);
      
      try {
        // Kullanıcı konumunu al
        const location = await getCurrentLocation();
        setUserLocation(location);

        // Venue verilerini yükle
        const cached = getCachedVenues<Venue[]>();
        if (cached && cached.length > 0) {
          setVenues(cached);
        } else {
          const venueData = await loadVenueData();
          setVenues(venueData);
          if (venueData.length > 0) {
            setCachedVenues(venueData);
          }
        }
        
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

  // Determine whether to show splash (first visit) or go straight to map.
  useEffect(() => {
    const visited = localStorage.getItem('visited_v1');
    if (visited) {
      setStage('map');
    } else {
      setStage('splash');
    }
  }, []);

  const handleSplashComplete = () => {
    // Mark visited so next visits skip the splash
    localStorage.setItem('visited_v1', 'true');
    // Flag the map to run the intro zoom sequence once (session-only)
    try {
      sessionStorage.setItem('fromSplash', 'true');
    } catch {
      // ignore if sessionStorage unavailable
    }
    setStage('map');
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

        {/* Üsküdar'a Hoşgeldiniz — larger black glassmorphic box with close (X) */}
        {showWelcome && (
          <div className="absolute top-6 left-6 z-50 w-96 max-w-sm rounded-3xl p-5 shadow-2xl border border-white/10 backdrop-blur-lg"
               style={{ background: 'linear-gradient(180deg, rgba(8,10,12,0.85), rgba(6,7,8,0.65))' }}>
            <div className="flex items-start justify-between">
              <div className="pr-3">
                <div className="font-extrabold text-2xl tracking-tight text-white">Üsküdar'a Hoşgeldiniz</div>
                <div className="text-sm mt-2 text-white/80 leading-snug">
                  Haritadan aktivite seçin; size en yakın alanları inceleyerek neler yapabileceğinizi keşfedin.
                </div>
              </div>
              <div className="ml-3 flex-shrink-0 flex items-center">
                <button
                  aria-label="Kapat"
                  onClick={() => setShowWelcome(false)}
                  className="w-9 h-9 flex items-center justify-center rounded-full bg-white/6 text-white hover:bg-white/12 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
    
            {/* Animated route flow styling (keeps CSS scoped to this component) */}
            <style>{`
              .animated-route {
                stroke-dasharray: 10 8;
                stroke-linecap: round;
                /* Faster flow per request */
                animation: dash 0.6s linear infinite;
                filter: drop-shadow(0 3px 6px rgba(0,0,0,0.45));
              }
              @keyframes dash {
                to { stroke-dashoffset: -120; }
              }
            `}</style>
          </div>
        )}

        {/* Ana harita */}
        {stage === 'splash' && <Splash onComplete={handleSplashComplete} duration={6000} />}
        {stage === 'map' && <MapContainer />}

        {/* Kategori paneli */}
        {stage === 'map' && <CategoryPanel />}
      </div>
    </ErrorBoundary>
  );
}

export default App;