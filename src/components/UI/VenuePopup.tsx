import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  const [activeImageIndex, setActiveImageIndex] = useState<number | null>(null);
  const touchStartRef = useRef<number | null>(null);
  const touchCurrentRef = useRef<number | null>(null);

  const processedImages = useMemo(() => {
    const fallback = '/vite.svg';
    if (!venue.images) return [];

    return venue.images
      .map((raw) => {
        if (!raw) return null;
        const sanitized = sanitizeRemoteImageUrl(raw);
        if (!sanitized) return null;
        const displaySrc = sanitized.startsWith('/')
          ? sanitized
          : buildProxiedImageUrl(sanitized);

        return {
          displaySrc,
          sanitized,
          fallback
        };
      })
      .filter(Boolean) as Array<{ displaySrc: string; sanitized: string; fallback: string }>;
  }, [venue.images]);

  const totalImages = processedImages.length;
  const viewerOpen = activeImageIndex !== null && totalImages > 0;

  useEffect(() => {
    if (totalImages === 0) {
      setActiveImageIndex(null);
      return;
    }

    setActiveImageIndex((prev) => {
      if (prev === null) return prev;
      if (prev >= totalImages) {
        return totalImages - 1;
      }
      return prev;
    });
  }, [totalImages]);

  const goToImage = (index: number) => {
    if (totalImages === 0) return;
    const normalized = ((index % totalImages) + totalImages) % totalImages;
    setActiveImageIndex(normalized);
  };

  const handlePrev = () => {
    if (!viewerOpen || totalImages <= 1 || activeImageIndex === null) return;
    goToImage(activeImageIndex - 1);
  };

  const handleNext = () => {
    if (!viewerOpen || totalImages <= 1 || activeImageIndex === null) return;
    goToImage(activeImageIndex + 1);
  };

  const handleTouchStart: React.TouchEventHandler<HTMLDivElement> = (event) => {
    if (!viewerOpen) return;
    touchStartRef.current = event.touches[0]?.clientX ?? null;
    touchCurrentRef.current = null;
  };

  const handleTouchMove: React.TouchEventHandler<HTMLDivElement> = (event) => {
    if (!viewerOpen) return;
    touchCurrentRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd: React.TouchEventHandler<HTMLDivElement> = () => {
    if (!viewerOpen) return;
    const startX = touchStartRef.current;
    const endX = touchCurrentRef.current;

    if (startX !== null && endX !== null) {
      const delta = startX - endX;
      const threshold = 30;
      if (delta > threshold) {
        handleNext();
      } else if (delta < -threshold) {
        handlePrev();
      }
    }

    touchStartRef.current = null;
    touchCurrentRef.current = null;
  };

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

      {totalImages > 0 && (
        <>
          {viewerOpen && activeImageIndex !== null && (
            <div
              className="mt-3 relative"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              <img
                src={processedImages[activeImageIndex]?.displaySrc ?? '/vite.svg'}
                alt={`${venue.name} ${activeImageIndex + 1}`}
                className="w-full h-48 rounded-xl object-cover"
                onError={(event) => {
                  const target = event.currentTarget;
                  if (target.src !== '/vite.svg') {
                    target.src = '/vite.svg';
                  }
                }}
              />

              {totalImages > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="absolute inset-y-0 left-0 flex items-center justify-center w-10 text-white bg-black/40 hover:bg-black/60 transition-colors rounded-l-xl"
                    aria-label="Önceki fotoğraf"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute inset-y-0 right-0 flex items-center justify-center w-10 text-white bg-black/40 hover:bg-black/60 transition-colors rounded-r-xl"
                    aria-label="Sonraki fotoğraf"
                  >
                    ›
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setActiveImageIndex(null)}
                className="absolute top-2 right-2 bg-black/50 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg"
                aria-label="Fotoğrafı kapat"
              >
                ×
              </button>

              <div className="absolute bottom-2 right-2 text-xs bg-black/50 text-white px-2 py-1 rounded-full">
                {activeImageIndex + 1}/{totalImages}
              </div>
            </div>
          )}

          <div className="mt-3 overflow-x-auto flex gap-2">
            {processedImages.map((img, idx) => {
              const isActive = viewerOpen && activeImageIndex === idx;
              return (
                <button
                  type="button"
                  key={img.sanitized + idx}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`relative flex-shrink-0 focus:outline-none ${isActive ? 'ring-2 ring-blue-500' : ''}`}
                >
                  <img
                    src={img.displaySrc}
                    alt={`${venue.name} ${idx + 1}`}
                    className="h-16 w-24 object-cover rounded-md"
                    onError={(event) => {
                      const target = event.currentTarget;
                      if (target.src !== img.fallback) {
                        target.src = img.fallback;
                      }
                    }}
                  />
                </button>
              );
            })}
          </div>
        </>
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