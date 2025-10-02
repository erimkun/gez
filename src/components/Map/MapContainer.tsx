import { useEffect, useMemo, useState, useRef } from 'react';
import { MapContainer as LeafletMapContainer, TileLayer, useMap, Polyline } from 'react-leaflet';
import { useVenueStore } from '../../stores/venueStore';
import VenueMarker from './VenueMarker';
import UserLocationMarker from './UserLocationMarker';
import 'leaflet/dist/leaflet.css';
import { calculateDistance } from '../../utils/distance';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Small wrappers that delegate to react-leaflet components while keeping JSX prop typing flexible.
// We intentionally suppress the explicit-any rule for these two lines only.
const AnyMapContainer: any = LeafletMapContainer as any;
const AnyTileLayer: any = TileLayer as any;
/* eslint-enable @typescript-eslint/no-explicit-any */

// Fix Leaflet default icons
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

// Map controller component
const MapController: React.FC = () => {
  const map = useMap();
  const mapCenter = useVenueStore(state => state.mapCenter);
  const mapZoom = useVenueStore(state => state.mapZoom);
  const route = useVenueStore(state => state.route);
  const selectedVenue = useVenueStore(state => state.selectedVenue);

  useEffect(() => {
    const current = map.getCenter();
    const [targetLat, targetLng] = mapCenter;
    const positionChanged =
      Math.abs(current.lat - targetLat) > 1e-6 ||
      Math.abs(current.lng - targetLng) > 1e-6;
    const zoomChanged = map.getZoom() !== mapZoom;

    // Avoid overriding selected-venue centering — when a venue is selected we'll handle
    // special offset centering separately.
    if (!selectedVenue) {
      if (positionChanged || zoomChanged) {
        map.setView(mapCenter, mapZoom);
      }
    } else {
      const [sLat, sLng] = selectedVenue.coordinates;
      if (Math.abs(sLat - targetLat) > 1e-6 || Math.abs(sLng - targetLng) > 1e-6) {
        if (positionChanged || zoomChanged) {
          map.setView(mapCenter, mapZoom);
        }
      }
    }
  }, [map, mapCenter, mapZoom, selectedVenue]);

  useEffect(() => {
    if (route && route.length > 0) {
      try {
        // fit map to route bounds with padding
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        map.fitBounds(route as any, { padding: [60, 60] });
      } catch (e) {
        console.warn('fitBounds failed', e);
      }
    }
  }, [map, route]);

  // When a venue is selected, center the map so the marker appears centered horizontally
  // and positioned at the lower third of the screen.
  useEffect(() => {
    if (!map || !selectedVenue) return;

    const latlng = L.latLng(selectedVenue.coordinates[0], selectedVenue.coordinates[1]);

    try {
      map.setView(latlng, map.getZoom());
    } catch {
      // ignore
    }

    const onMoveEnd = () => {
      try {
        const size = map.getSize();
        const desiredPoint = L.point(size.x / 2, Math.round(size.y * (2 / 3)));
        const targetPoint = map.latLngToContainerPoint(latlng);
        const delta = desiredPoint.subtract(targetPoint);
        map.panBy(delta, { animate: true, duration: 0.4 });
      } catch (err) {
        console.warn('selectedVenue centering failed', err);
      }
    };

    map.once('moveend', onMoveEnd);
    const t = window.setTimeout(onMoveEnd, 120);
    return () => {
      map.off('moveend', onMoveEnd);
      window.clearTimeout(t);
    };
  }, [map, selectedVenue]);

  return null;
};

const MapContainer: React.FC = () => {
  const filteredVenues = useVenueStore(state => state.filteredVenues);
  const selectedVenueId = useVenueStore(state => state.selectedVenue?.id ?? null);
  const userLocation = useVenueStore(state => state.userLocation);
  const mapCenter = useVenueStore(state => state.mapCenter);
  const mapZoom = useVenueStore(state => state.mapZoom);
  const route = useVenueStore(state => state.route);
  const routeDistance = useVenueStore(state => state.routeDistance);
  const routeDuration = useVenueStore(state => state.routeDuration);
  const clearRoute = useVenueStore(state => state.clearRoute);
  const setMapCenter = useVenueStore(state => state.setMapCenter);
  const setMapZoom = useVenueStore(state => state.setMapZoom);
  const setSelectedVenue = useVenueStore(state => state.setSelectedVenue);

  const [visibleVenues, setVisibleVenues] = useState(filteredVenues);
  const selectedVenue = useMemo(
    () => filteredVenues.find(venue => venue.id === selectedVenueId) ?? null,
    [filteredVenues, selectedVenueId]
  );

  // Helper to avoid unnecessary state updates which can cause render loops.
  const venuesEqual = (a: typeof visibleVenues, b: typeof visibleVenues) => {
    if (a === b) return true;
    if (!a || !b) return false;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i].id !== b[i].id) return false;
    }
    return true;
  };

  // Load nearest venues first (initially show up to 50 nearest to user if available).
  // Also add a viewport-based loader: when the map moves/zooms, only venues inside the current map bounds
  // are loaded (so off-screen/off-focus venues are not fetched into visibleVenues).
  useEffect(() => {
    if (filteredVenues.length === 0) {
      setVisibleVenues([]);
      return;
    }

    const NEAREST_COUNT = 50;

    // If we have a user location, sort by geographic distance; otherwise fallback to array order.
    if (userLocation) {
      const sorted = filteredVenues
        .slice()
        .sort((a, b) =>
          calculateDistance(userLocation.lat, userLocation.lng, a.coordinates[0], a.coordinates[1]) -
          calculateDistance(userLocation.lat, userLocation.lng, b.coordinates[0], b.coordinates[1])
        );

      const initial = selectedVenue
        ? [selectedVenue, ...sorted.filter(v => v.id !== selectedVenue.id).slice(0, NEAREST_COUNT - 1)]
        : sorted.slice(0, NEAREST_COUNT);

      setVisibleVenues(initial);
    } else {
      const initial = selectedVenue
        ? [selectedVenue, ...filteredVenues.filter(v => v.id !== selectedVenue.id).slice(0, NEAREST_COUNT - 1)]
        : filteredVenues.slice(0, NEAREST_COUNT);

      setVisibleVenues(initial);
    }
  }, [filteredVenues, userLocation, selectedVenue]);

  // Component inside MapContainer that hooks into the Leaflet map instance and updates visibleVenues
  // based on the current map bounds. This ensures pins are only loaded when in view as user pans/zooms.
  function MapViewportLoader() {
    const map = useMap();
    const updatingRef = useRef(false);
    const debounceTimerRef = useRef<number | null>(null);

    // Use refs to read latest filteredVenues/userLocation without forcing this effect to re-run.
    const filteredVenuesRef = useRef(filteredVenues);
    const userLocationRef = useRef(userLocation);

    useEffect(() => {
      filteredVenuesRef.current = filteredVenues;
    }, [filteredVenues]);

    useEffect(() => {
      userLocationRef.current = userLocation;
    }, [userLocation]);

    useEffect(() => {
      if (!map) return;

      const updateForViewport = () => {
        try {
          if (updatingRef.current) return;
          updatingRef.current = true;

          const bounds = map.getBounds();
          const fv = filteredVenuesRef.current ?? [];
          const ul = userLocationRef.current ?? null;

          const inView = fv.filter(v =>
            bounds.contains(L.latLng(v.coordinates[0], v.coordinates[1]))
          );

          if (inView.length > 0) {
            if (ul) {
              inView.sort((a, b) =>
                calculateDistance(ul.lat, ul.lng, a.coordinates[0], a.coordinates[1]) -
                calculateDistance(ul.lat, ul.lng, b.coordinates[0], b.coordinates[1])
              );
            }
            setVisibleVenues(prev => (venuesEqual(prev, inView) ? prev : inView));
          } else {
            const FallbackCount = 50;
            if (ul && fv.length > 0) {
              const sorted = fv.slice().sort((a, b) =>
                calculateDistance(ul.lat, ul.lng, a.coordinates[0], a.coordinates[1]) -
                calculateDistance(ul.lat, ul.lng, b.coordinates[0], b.coordinates[1])
              );
              const next = sorted.slice(0, FallbackCount);
              setVisibleVenues(prev => (venuesEqual(prev, next) ? prev : next));
            } else {
              const next = fv.slice(0, FallbackCount);
              setVisibleVenues(prev => (venuesEqual(prev, next) ? prev : next));
            }
          }
        } catch (err) {
          console.warn('Viewport update failed', err);
        } finally {
          if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = window.setTimeout(() => {
            updatingRef.current = false;
          }, 150);
        }
      };

      // Update when map finishes moving/zooming
      map.on('moveend', updateForViewport);
      map.on('zoomend', updateForViewport);

      // Run once on mount (defer to next tick to avoid synchronous state churn)
      const initTimer = window.setTimeout(updateForViewport, 0);

      return () => {
        map.off('moveend', updateForViewport);
        map.off('zoomend', updateForViewport);
        if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
        window.clearTimeout(initTimer);
      };
    }, [map]);

    return null;
  }

  // IntroZoom: runs a Turkey → İstanbul → Üsküdar flyTo sequence once when arriving from the splash.
  // Uses sessionStorage flag 'fromSplash' which is set by the Splash/App flow.
  function IntroZoom() {
    const map = useMap();
    useEffect(() => {
      try {
        const fromSplash = sessionStorage.getItem('fromSplash') === 'true';
        if (!fromSplash || !map) return;
        // 1) Fly to İstanbul (approx) after a short delay
        const t1 = window.setTimeout(() => {
          try {
            map.flyTo([41.0082, 28.9784], 10, { duration: 3 });
          } catch {
            // ignore
          }
        }, 800);
        // 2) Fly to Üsküdar
        const t2 = window.setTimeout(() => {
          try {
            map.flyTo([41.0329, 29.0260], 13, { duration: 3 });
          } catch {
            // ignore
          }
        }, 4800);
        // 3) cleanup flag after done so it does not replay
        const t3 = window.setTimeout(() => {
          try {
            sessionStorage.removeItem('fromSplash');
          } catch {
            // ignore
          }
        }, 8200);
        return () => {
          window.clearTimeout(t1);
          window.clearTimeout(t2);
          window.clearTimeout(t3);
        };
      } catch {
        // swallow errors to avoid breaking the map UI
      }
    }, [map]);

    return null;
  }

  // ZoomButtons component uses useMap and is defined inside this file
  function ZoomButtons() {
    const map = useMap();
    return (
      <div className="absolute top-4 right-4 z-40 flex flex-col space-y-2">
        <button
          onClick={() => map.setZoom(map.getZoom() + 1)}
          className="glass w-12 h-12 rounded-xl flex items-center justify-center text-white hover:bg-white/20 transition-colors"
        >
          <span className="text-xl font-bold">+</span>
        </button>
        <button
          onClick={() => map.setZoom(map.getZoom() - 1)}
          className="glass w-12 h-12 rounded-xl flex items-center justify-center text-white hover:bg-white/20 transition-colors"
        >
          <span className="text-xl font-bold">−</span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <AnyMapContainer
        center={mapCenter}
        zoom={mapZoom}
        style={{ height: '100%', width: '100%' }}
        className="z-0"
        zoomControl={false}
        preferCanvas
      >
        {/* Tile Layer with fallback */}
        <AnyTileLayer
          attribution="Map data © OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          errorTileUrl="https://via.placeholder.com/256x256/cccccc/666666?text=Map+Tile"
        />
        
        {/* Map Controller */}
        <MapController />
        <MapViewportLoader />
        <IntroZoom />
        
        {/* User Location Marker */}
        {userLocation && (
          <UserLocationMarker 
            position={[userLocation.lat, userLocation.lng]}
            accuracy={userLocation.accuracy}
          />
        )}
        
        {/* Venue Markers */}
        {visibleVenues.map((venue) => (
          <VenueMarker
            key={venue.id}
            venue={venue}
            isSelected={selectedVenueId === venue.id}
            onClick={(v) => setSelectedVenue(v)}
          />
        ))}

        {/* Route polyline (if any) - colorful animated dashed flow */}
        {route && route.length > 0 && (
          <>
            {/* SVG defs for gradient used by the animated stroke.
                Kept as zero-size SVG so gradient id is present in DOM for the Leaflet path to reference. */}
            <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
              <defs>
                <linearGradient id="route-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#2ecc71" />
                  <stop offset="14%" stopColor="#3498db" />
                  <stop offset="28%" stopColor="#7b2ff7" />
                  <stop offset="42%" stopColor="#ff6fb5" />
                  <stop offset="56%" stopColor="#ff3b3b" />
                  <stop offset="70%" stopColor="#ff8a00" />
                  <stop offset="84%" stopColor="#ffd400" />
                  <stop offset="100%" stopColor="#2ecc71" />
                </linearGradient>
              </defs>
            </svg>

            {/* Soft base path to provide glow/background */}
            <Polyline
              positions={route}
              pathOptions={{ color: '#93c5fd', weight: 10, opacity: 0.45 }}
            />

            {/* Animated dashed path that references the SVG gradient */}
            <Polyline
              positions={route}
              pathOptions={{ className: 'animated-gradient-route', weight: 6, opacity: 1 }}
            />

            {/* Scoped styles for the animated gradient stroke (dashes + flow speed) */}
            <style>{`
              .animated-gradient-route {
                stroke: url(#route-gradient);
                stroke-linecap: round;
                stroke-dasharray: 18 10; /* larger dashes, fewer gaps */
                animation: dash 0.6s linear infinite; /* faster flow */
                filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));
              }
              @keyframes dash {
                to { stroke-dashoffset: -220; }
              }
            `}</style>
          </>
        )}

        {/* Zoom controls rendered inside MapContainer so useMap has context */}
        <ZoomButtons />
      </AnyMapContainer>

      {/* Route summary card */}
      {route && route.length > 0 && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-3xl bg-white/95 border border-gray-200 rounded-2xl shadow-xl p-4 animate-route-slide">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">Yol Tarifi</div>
              <div className="text-lg font-semibold text-gray-900">
                {routeDistance && routeDistance > 1000
                  ? `${(routeDistance / 1000).toFixed(1)} km`
                  : `${Math.round(routeDistance ?? 0)} m`}
                {' · '}
                {routeDuration
                  ? `${Math.round((routeDuration ?? 0) / 60)} dk`
                  : ''}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (route && route[0]) {
                    // center map on route start via store so MapController updates view
                    setMapCenter([route[0][0], route[0][1]]);
                    setMapZoom(16);
                  }
                }}
                className="px-3 py-2 rounded-md bg-gray-100 text-gray-900 hover:bg-gray-200 transition-colors"
              >
                Center
              </button>
              <button
                onClick={() => {
                  clearRoute();
                }}
                className="px-3 py-2 rounded-md bg-red-500 text-white hover:bg-red-600 transition-colors"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapContainer;