import React from 'react';
import type { Venue } from '../../types/venue.ts';
import { useVenueStore } from '../../stores/venueStore';
import { getWalkingRoute } from '../../utils/routingService';
import { buildProxiedImageUrl, sanitizeRemoteImageUrl } from '../../utils/image';

interface Props {
  venue: Venue;
  onClose?: () => void;
}

const VenuePopup: React.FC<Props> = ({ venue, onClose }) => {
  const setRoute = useVenueStore(s => s.setRoute);
  const setRouting = useVenueStore(s => s.setRouting);
  const userLocation = useVenueStore(state => state.userLocation);

  const handleDirections = async () => {
    // If no user location, notify user
    if (!userLocation) {
      // simple fallback: prompt user to allow location
      alert('Kullanıcı konumu bulunamadı. Lütfen konum iznini etkinleştirin.');
      return;
    }

    try {
      setRouting(true);
      const route = await getWalkingRoute(
        [userLocation.lat, userLocation.lng],
        venue.coordinates
      );

      setRoute(route.coordinates, route.distance, route.duration);
    } catch (err) {
    console.error('Routing failed', err);
    alert('Yol tarifi alınamadı. Konsolu kontrol edin.');
    } finally {
      setRouting(false);
      onClose?.();
    }
  };

  return (
    <div className="w-72 max-w-xs">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <h3 className="text-lg font-semibold">{venue.name}</h3>
          <p className="text-xs text-gray-500">{venue.category}</p>
          {venue.address && <p className="text-xs text-gray-600 mt-1">{venue.address}</p>}
        </div>
      </div>

      {venue.images?.length > 0 && (
        <div className="mt-3 overflow-x-auto flex gap-2">
          {venue.images.map((rawSrc, idx) => {
            const fallback = '/vite.svg';
            const sanitized = sanitizeRemoteImageUrl(rawSrc);
            const displaySrc = sanitized.startsWith('/') ? sanitized : buildProxiedImageUrl(sanitized);
            return (
              <img
                key={idx}
                src={displaySrc}
                alt={`${venue.name} ${idx + 1}`}
                className="h-16 w-24 object-cover rounded-md"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target.src !== fallback) {
                    target.src = fallback;
                  }
                }}
              />
            );
          })}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex-1">
          {typeof venue.rating === 'number' && (
            <div className="flex items-center gap-2">
              <span className="text-yellow-400">⭐</span>
              <span className="text-sm font-medium">{venue.rating}</span>
              <span className="text-xs text-gray-500">({venue.reviews_count ?? 0})</span>
            </div>
          )}
          {venue.phone && (
            <a href={`tel:${venue.phone}`} className="block text-xs text-blue-600 mt-1">{venue.phone}</a>
          )}
          {venue.website && (
            <a href={venue.website} target="_blank" rel="noopener noreferrer" className="block text-xs text-blue-600 mt-1">Website</a>
          )}
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button onClick={handleDirections} className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-md text-sm">
          Yol Tarifi
        </button>
        <button onClick={onClose} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 rounded-md text-sm">
          Kapat
        </button>
      </div>
    </div>
  );
};

export default VenuePopup;