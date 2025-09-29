import React, { useEffect } from 'react';
import { MapContainer as LeafletMapContainer, TileLayer, useMap, Polyline } from 'react-leaflet';
import { useVenueStore } from '../../stores/venueStore';
import VenueMarker from './VenueMarker';
import UserLocationMarker from './UserLocationMarker';
import 'leaflet/dist/leaflet.css';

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
  const { mapCenter, mapZoom, route } = useVenueStore();

  useEffect(() => {
    map.setView(mapCenter, mapZoom);
  }, [map, mapCenter, mapZoom]);

  useEffect(() => {
    if (route && route.length > 0) {
      try {
        // fit map to route bounds with padding
        // route is stored as [lat,lng][]; cast to any to avoid strict leaflet type dependency
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        map.fitBounds(route as any, { padding: [60, 60] });
      } catch (e) {
        console.warn('fitBounds failed', e);
      }
    }
  }, [map, route]);

  return null;
};

const MapContainer: React.FC = () => {
  const {
    filteredVenues,
    selectedVenue,
    userLocation,
    mapCenter,
    mapZoom,
    // routing
    route,
    routeDistance,
    routeDuration,
    clearRoute
  } = useVenueStore();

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
      >
        {/* Tile Layer with fallback */}
        <AnyTileLayer
          attribution="Map data © OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          errorTileUrl="https://via.placeholder.com/256x256/cccccc/666666?text=Map+Tile"
        />
        
        {/* Map Controller */}
        <MapController />
        
        {/* User Location Marker */}
        {userLocation && (
          <UserLocationMarker 
            position={[userLocation.lat, userLocation.lng]}
            accuracy={userLocation.accuracy}
          />
        )}
        
        {/* Venue Markers */}
        {filteredVenues.map((venue) => (
          <VenueMarker
            key={venue.id}
            venue={venue}
            isSelected={selectedVenue?.id === venue.id}
            onClick={() => {}}
          />
        ))}

        {/* Route polyline (if any) */}
        {route && route.length > 0 && (
          <Polyline
            positions={route}
            pathOptions={{ color: '#3b82f6', weight: 5, opacity: 0.85 }}
          />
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
                  // center map on route start
                  if (route && route[0]) {
                    // map centering via store
                    // we can set center to first point
                    // mapController will react to mapCenter changes
                    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
                    null;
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