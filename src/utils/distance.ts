// Haversine formülü ile mesafe hesaplama (km cinsinden)
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Dünya'nın yarıçapı (km)
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 100) / 100; // 2 ondalık basamak
}

// Derece to Radian dönüşümü
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

// Yürüme süresi hesaplama (dakika cinsinden)
// Ortalama yürüme hızı: 5 km/h
export function calculateWalkingTime(distanceKm: number): number {
  const walkingSpeedKmh = 5;
  const timeHours = distanceKm / walkingSpeedKmh;
  const timeMinutes = timeHours * 60;
  
  return Math.round(timeMinutes);
}

// Mesafeyi formatla
export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)}m`;
  }
  return `${distanceKm}km`;
}

// Yürüme süresini formatla
export function formatWalkingTime(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} dk`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}s ${remainingMinutes}dk`;
}