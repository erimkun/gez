import type { UserLocation } from '../types/venue';
import { DEFAULT_CENTER } from '../types/venue';

export interface GeolocationOptions {
  timeout?: number;
  maximumAge?: number;
  enableHighAccuracy?: boolean;
}

export function getCurrentLocation(
  options: GeolocationOptions = {}
): Promise<UserLocation> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }

    const defaultOptions: PositionOptions = {
      timeout: 10000,
      maximumAge: 300000, // 5 dakika
      enableHighAccuracy: true,
      ...options
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
      },
      (error) => {
        console.warn('Geolocation error:', error.message);
        
        // Fallback olarak İstanbul Üsküdar merkezi döndür
        resolve({
          lat: DEFAULT_CENTER[0],
          lng: DEFAULT_CENTER[1],
          accuracy: undefined
        });
      },
      defaultOptions
    );
  });
}

export function watchUserLocation(
  callback: (location: UserLocation) => void,
  options: GeolocationOptions = {}
): number | null {
  if (!navigator.geolocation) {
    return null;
  }

  const defaultOptions: PositionOptions = {
    timeout: 10000,
    maximumAge: 60000, // 1 dakika
    enableHighAccuracy: true,
    ...options
  };

  return navigator.geolocation.watchPosition(
    (position) => {
      callback({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy
      });
    },
    (error) => {
      console.warn('Geolocation watch error:', error.message);
      // Fallback location
      callback({
        lat: DEFAULT_CENTER[0],
        lng: DEFAULT_CENTER[1]
      });
    },
    defaultOptions
  );
}

export function clearLocationWatch(watchId: number): void {
  if (navigator.geolocation) {
    navigator.geolocation.clearWatch(watchId);
  }
}

// Konum izni kontrolü
export async function checkLocationPermission(): Promise<PermissionState> {
  if (!navigator.permissions) {
    return 'prompt';
  }
  
  try {
    const permission = await navigator.permissions.query({ name: 'geolocation' });
    return permission.state;
  } catch {
    return 'prompt';
  }
}