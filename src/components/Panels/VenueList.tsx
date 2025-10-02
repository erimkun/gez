import React, { useState, useMemo } from 'react';
import { useVenueStore } from '../../stores/venueStore';
import type { Venue } from '../../types/venue';
import { calculateDistance, formatDistance, calculateWalkingTime, formatWalkingTime } from '../../utils/distance';
import { getWalkingRoute } from '../../utils/routingService';
import { buildProxiedImageUrl, sanitizeRemoteImageUrl } from '../../utils/image';
import { Star, MapPin, Clock, Phone, Globe, Navigation } from 'lucide-react';

interface VenueListProps {
  venues: Venue[];
  textColor?: string;
}

const VenueList: React.FC<VenueListProps> = ({ venues, textColor }) => {
  const { setSelectedVenue, userLocation, setRoute, setRouting } = useVenueStore();
  const [failedImages, setFailedImages] = useState<string[]>([]);

  // Use images.weserv.nl proxy for external images to avoid CORS/hotlink issues.
  const proxify = (rawUrl: string) => {
    if (!rawUrl) return rawUrl;
    const normalized = sanitizeRemoteImageUrl(rawUrl);
    if (normalized.startsWith('/')) return normalized;
    if (failedImages.includes(normalized)) {
      return '/vite.svg';
    }
    return buildProxiedImageUrl(normalized);
  };

  const handleVenueSelect = async (venue: Venue) => {
    setSelectedVenue(venue);

    // If we have user location, compute and store walking route
    if (!userLocation) return;

    try {
      setRouting(true);
      const routeResult = await getWalkingRoute(
        [userLocation.lat, userLocation.lng],
        venue.coordinates
      );
      setRoute(routeResult.coordinates, routeResult.distance, routeResult.duration);
    } catch (err) {
      console.error('Failed to get route', err);
    } finally {
      setRouting(false);
    }
  };

  const getDistanceInfo = (venue: Venue) => {
    if (!userLocation) return null;
    
    const distance = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      venue.coordinates[0],
      venue.coordinates[1]
    );
    
    const walkingTime = calculateWalkingTime(distance);
    
    return {
      distance: formatDistance(distance),
      walkingTime: formatWalkingTime(walkingTime)
    };
  };

  // Sort venues by proximity (nearest → farthest) when userLocation is available.
  const sortedVenues = useMemo(() => {
    if (!userLocation) return venues;
    return venues
      .slice()
      .map(v => ({
        venue: v,
        dist: calculateDistance(userLocation.lat, userLocation.lng, v.coordinates[0], v.coordinates[1])
      }))
      .sort((a, b) => a.dist - b.dist)
      .map(x => x.venue);
  }, [venues, userLocation]);

  // Resolve text colors when panel is expanded — user requested opened texts be black like "Doğa"
  const mainColor = textColor ?? '#ffffff';
  const mutedColor = textColor
    ? (textColor === '#000000' ? 'rgba(0,0,0,0.75)' : textColor)
    : 'rgba(255,255,255,0.75)';

  if (venues.length === 0) {
    return (
      <div className="p-8 text-center">
        <div style={{ color: mutedColor }} className="text-lg">Bu kategoride mekan bulunamadı</div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      {sortedVenues.map((venue) => {
        const distanceInfo = getDistanceInfo(venue);
        
        return (
          <div
            key={venue.id}
            onClick={() => handleVenueSelect(venue)}
            className="bg-white/10 rounded-2xl p-4 cursor-pointer transition-all duration-200 hover:bg-white/20 hover:scale-[1.02]"
            style={{ border: '1px solid rgba(255,255,255,0.08)' }}
          >
            {/* Venue görsel ve temel bilgi */}
            <div className="flex space-x-4">
              {/* Thumbnail */}
              <div className="flex-shrink-0">
                <img
                  src={(() => {
                    const orig = (venue.images && venue.images[0])
                      ? (venue.images[0].startsWith('//') ? `https:${venue.images[0]}` : venue.images[0])
                      : '/vite.svg';
                    return orig.startsWith('/') ? orig : proxify(orig);
                  })()}
                  data-orig={(() => {
                    const orig = (venue.images && venue.images[0])
                      ? (venue.images[0].startsWith('//') ? `https:${venue.images[0]}` : venue.images[0])
                      : '/vite.svg';
                    return sanitizeRemoteImageUrl(orig);
                  })()}
                  alt={venue.name}
                  loading="lazy"
                  className="w-20 h-20 rounded-xl object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    const rawFailedUrl = target.getAttribute('data-orig') || target.src;
                    if (!rawFailedUrl) return;
                    const normalizedFailedUrl = sanitizeRemoteImageUrl(rawFailedUrl);
                    console.warn('[VenueList] image failed to load (using placeholder):', normalizedFailedUrl);
                    setFailedImages((s) => (s.includes(normalizedFailedUrl) ? s : [...s, normalizedFailedUrl]));
                    if (target.src !== '/vite.svg') {
                      target.src = '/vite.svg';
                    }
                  }}
                />
              </div>

              {/* Venue detayları */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg leading-tight" style={{ color: mainColor }}>
                      {venue.name}
                    </h3>
                    
                    {venue.description && (
                      <p className="text-sm mt-1 line-clamp-1" style={{ color: mutedColor }}>
                        {venue.description}
                      </p>
                    )}
                    
                    <div className="flex items-center mt-2 space-x-4 text-xs" style={{ color: mutedColor }}>
                      {/* Rating */}
                      <div className="flex items-center space-x-1">
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                        <span>{venue.rating}</span>
                        <span>({venue.reviews_count})</span>
                      </div>
                      
                      {/* Kategori */}
                      <span className="px-2 py-1 bg-white/20 rounded-full" style={{ color: mainColor }}>
                        {venue.category}
                      </span>
                    </div>
                  </div>

                  {/* Mesafe bilgisi */}
                  {distanceInfo && (
                    <div className="text-right text-sm ml-2" style={{ color: mutedColor }}>
                      <div className="flex items-center space-x-1">
                        <Navigation className="w-3 h-3" />
                        <span>{distanceInfo.distance}</span>
                      </div>
                      <div className="flex items-center space-x-1 mt-1">
                        <Clock className="w-3 h-3" />
                        <span>{distanceInfo.walkingTime}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Adres ve çalışma saatleri */}
                <div className="mt-3 space-y-1">
                  <div className="flex items-start space-x-2 text-sm" style={{ color: mutedColor }}>
                    <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span className="line-clamp-1">{venue.address}</span>
                  </div>
                  
                  <div className="flex items-center space-x-2 text-sm" style={{ color: mutedColor }}>
                    <Clock className="w-3 h-3 flex-shrink-0" />
                    <span>{venue.workday_timing}</span>
                    {venue.closed_on && venue.closed_on.length > 0 && (
                      <span style={{ color: '#b91c1c' }}>
                        • {venue.closed_on.join(', ')} kapalı
                      </span>
                    )}
                  </div>
                </div>

                {/* İletişim bilgileri */}
                <div className="flex items-center space-x-4 mt-2">
                  {venue.phone && (
                    <div className="flex items-center space-x-1 text-xs" style={{ color: mutedColor }}>
                      <Phone className="w-3 h-3" />
                      <span>{venue.phone}</span>
                    </div>
                  )}
                  
                  {venue.website && (
                    <div className="flex items-center space-x-1 text-xs" style={{ color: mutedColor }}>
                      <Globe className="w-3 h-3" />
                      <span>Website</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
      {failedImages.length > 0 && (
        <div className="p-2 text-xs text-red-300">
          <div className="font-semibold mb-1">Failed images (debug):</div>
          <ul className="list-disc ml-4">
            {failedImages.slice(0, 10).map((u) => (
              <li key={u}>
                <a href={u} target="_blank" rel="noreferrer" className="underline">
                  {u}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default VenueList;