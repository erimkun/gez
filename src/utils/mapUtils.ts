import type { Venue } from '../types/venue';
import type { UserLocation } from '../types/venue';
import { calculateDistance } from './distance';

export function groupByCategory(venues: Venue[]) {
  const map = new Map<string, Venue[]>();
  for (const v of venues) {
    const list = map.get(v.category) ?? [];
    list.push(v);
    map.set(v.category, list);
  }
  return map;
}

/**
 * Calculate bounds for a set of venues to fit them all in view
 */
export function calculateVenuesBounds(venues: Venue[]): [[number, number], [number, number]] {
  if (venues.length === 0) {
    return [[41.0214, 29.0053], [41.0214, 29.0053]]; // Default Istanbul Üsküdar bounds
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  venues.forEach(venue => {
    const [lat, lng] = venue.coordinates;
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
  });

  // Add some padding to the bounds
  const padding = 0.01;
  return [
    [minLat - padding, minLng - padding],
    [maxLat + padding, maxLng + padding]
  ];
}

/**
 * Filter venues by distance from user location
 */
export function filterVenuesByDistance(
  venues: Venue[],
  userLocation: UserLocation,
  maxDistanceKm: number = 5
): Venue[] {
  return venues.filter(venue => {
    const distance = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      venue.coordinates[0],
      venue.coordinates[1]
    );
    return distance <= maxDistanceKm;
  });
}

/**
 * Sort venues by distance from user location
 */
export function sortVenuesByDistance(venues: Venue[], userLocation: UserLocation): Venue[] {
  return [...venues].sort((a, b) => {
    const distA = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      a.coordinates[0],
      a.coordinates[1]
    );
    const distB = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      b.coordinates[0],
      b.coordinates[1]
    );
    return distA - distB;
  });
}

/**
 * Get unique categories from venues array
 */
export function getUniqueCategories(venues: Venue[]): string[] {
  const categories = new Set<string>();
  venues.forEach(venue => categories.add(venue.category));
  return Array.from(categories);
}

/**
 * Fallback tile layer URL for when OpenStreetMap tiles fail
 */
export function getFallbackTileUrl(): string {
  return 'https://via.placeholder.com/256x256/cccccc/666666?text=Map+Tile';
}

/**
 * Check if a coordinate is within Istanbul bounds
 */
export function isWithinIstanbulBounds(lat: number, lng: number): boolean {
  // Approximate Istanbul bounds
  const ISTANBUL_BOUNDS: [[number, number], [number, number]] = [
    [40.8, 28.5], // Southwest corner
    [41.4, 29.8]  // Northeast corner
  ];
  
  return (
    lat >= ISTANBUL_BOUNDS[0][0] &&
    lat <= ISTANBUL_BOUNDS[1][0] &&
    lng >= ISTANBUL_BOUNDS[0][1] &&
    lng <= ISTANBUL_BOUNDS[1][1]
  );
}

/**
 * Debounce function for map events to improve performance
 */
export function debounce<T extends (...args: unknown[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: number;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}
