export interface Venue {
  id: string;
  name: string;
  description?: string;
  category: string;
  address: string;
  coordinates: [number, number]; // [lat, lng]
  phone?: string;
  website?: string;
  workday_timing: string;
  closed_on?: string[];
  images: string[];
  rating: number;
  reviews_count: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  venues?: Venue[];
}

export interface UserLocation {
  lat: number;
  lng: number;
  accuracy?: number;
}

export interface MapState {
  center: [number, number];
  zoom: number;
  selectedVenue: Venue | null;
  userLocation: UserLocation | null;
  selectedCategory: string | null;
  filteredVenues: Venue[];
}

// Kategori tanımlamaları
export const CATEGORIES: Category[] = [
  {
    id: 'eglence',
    name: 'Eğlence',
    icon: '🎮',
    color: '#FF6B6B'
  },
  {
    id: 'kultur-sanat',
    name: 'Kültür-Sanat',
    icon: '🎨',
    color: '#4ECDC4'
  },
  {
    id: 'yemek',
    name: 'Yemek',
    icon: '🍽️',
    color: '#45B7D1'
  },
  {
    id: 'doga',
    name: 'Doğa',
    icon: '🌳',
    color: '#96CEB4'
  }
];

// İstanbul Üsküdar varsayılan konumu
export const DEFAULT_CENTER: [number, number] = [41.0214, 29.0053];
export const DEFAULT_ZOOM = 13;