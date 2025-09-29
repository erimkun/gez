import { create } from 'zustand';
import type { Venue, UserLocation } from '../types/venue';
import { DEFAULT_CENTER, DEFAULT_ZOOM, CATEGORIES } from '../types/venue';

interface VenueStore {
  // State
  venues: Venue[];
  filteredVenues: Venue[];
  selectedCategory: string | null;
  selectedVenue: Venue | null;
  userLocation: UserLocation | null;
  mapCenter: [number, number];
  mapZoom: number;
  isLoading: boolean;
  error: string | null;

  // Routing state
  route: [number, number][]; // polyline coordinates [lat,lng]
  routeDistance: number | null; // meters
  routeDuration: number | null; // seconds
  isRouting: boolean;
  
  // Actions
  setVenues: (venues: Venue[]) => void;
  setSelectedCategory: (category: string | null) => void;
  setSelectedVenue: (venue: Venue | null) => void;
  setUserLocation: (location: UserLocation | null) => void;
  setMapCenter: (center: [number, number]) => void;
  setMapZoom: (zoom: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  filterVenuesByCategory: (category: string) => void;
  resetFilters: () => void;

  // Routing actions
  setRoute: (coords: [number, number][], distance: number, duration: number) => void;
  clearRoute: () => void;
  setRouting: (routing: boolean) => void;
}

export const useVenueStore = create<VenueStore>((set, get) => ({
  // Initial state
  venues: [],
  filteredVenues: [],
  selectedCategory: null,
  selectedVenue: null,
  userLocation: null,
  mapCenter: DEFAULT_CENTER,
  mapZoom: DEFAULT_ZOOM,
  isLoading: false,
  error: null,

  // routing defaults
  route: [],
  routeDistance: null,
  routeDuration: null,
  isRouting: false,

  // Actions
  setVenues: (venues) => {
    set({ venues, filteredVenues: venues });
  },

  setSelectedCategory: (category) => {
    set({ selectedCategory: category });
    if (category) {
      get().filterVenuesByCategory(category);
    } else {
      get().resetFilters();
    }
  },

  setSelectedVenue: (venue) => {
    set({ selectedVenue: venue });
    if (venue) {
      set({ mapCenter: venue.coordinates, mapZoom: 16 });
    }
  },

  setUserLocation: (location) => {
    set({ userLocation: location });
  },

  setMapCenter: (center) => {
    set({ mapCenter: center });
  },

  setMapZoom: (zoom) => {
    set({ mapZoom: zoom });
  },

  setLoading: (loading) => {
    set({ isLoading: loading });
  },

  setError: (error) => {
    set({ error });
  },

  filterVenuesByCategory: (categoryId) => {
    const { venues } = get();
  
    // normalize strings: lowercase + remove diacritics for robust matching (eg. "Eğlence" vs "eglence")
    const normalize = (s: string) =>
      String(s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
  
    const categoryObj = CATEGORIES.find(c => c.id === categoryId);
    const categoryNameNorm = normalize(categoryObj?.name ?? categoryId);
    const categoryIdNorm = normalize(categoryId);

    // Expanded mapping for common subcategories / keywords found in data files.
    const CATEGORY_MATCHES: Record<string, string[]> = {
      'eglence': [
        'sinema', 'sinema salonu', 'tiyatro', 'tiyatro sahnesi', 'kafe', 'bar', 'alisveris', 'alisveris merkezi',
        'etkinlik', 'etkinlik mekani', 'etkinlik mekanı', 'etkinlik mekani', 'etkinlik mekani'
      ],
      'kultur-sanat': [
        'kultur', 'kültür', 'kultur merkezi', 'kültür merkezi', 'muze', 'müze', 'sanat', 'sanat merkezi', 'sanat muzesi',
        'tarihi', 'tarihi yer', 'konferans', 'konferans merkezi', 'etkinlik'
      ],
      'yemek': [
        'yemek', 'restoran', 'kafe', 'cafe', 'lokanta', 'fast food', 'pastane'
      ],
      'doga': [
        'doga', 'doğa', 'park', 'koru', 'korusu', 'piknik', 'botanik bahce', 'botanik bahçesi',
        'orman', 'plaj', 'mesire', 'tabiat', 'milli park', 'millet bahcesi', 'millet bahçesi',
        'seyrantepe korusu', 'kent ormani'
      ]
    };
  
    const matches = CATEGORY_MATCHES[categoryId] || [];
  
    const filtered = venues.filter(venue => {
      const venueCategory = normalize(venue.category || '');
      const venueName = normalize(venue.name || '');
  
      // Direct matches (existing logic)
      if (
        venueCategory.includes(categoryNameNorm) ||
        venueCategory.includes(categoryIdNorm) ||
        venueName.includes(categoryNameNorm) ||
        venueName.includes(categoryIdNorm)
      ) {
        return true;
      }
  
      // Try keyword mapping match (covers subcategories from data files)
      for (const m of matches) {
        if (venueCategory.includes(normalize(m))) return true;
      }
  
      return false;
    });
  
    set({ filteredVenues: filtered });
  },
  
  resetFilters: () => {
    const { venues } = get();
    set({ filteredVenues: venues, selectedCategory: null });
  },

  // Routing actions
  setRoute: (coords, distance, duration) => {
    set({ route: coords, routeDistance: distance, routeDuration: duration });
  },

  clearRoute: () => {
    set({ route: [], routeDistance: null, routeDuration: null });
  },

  setRouting: (routing) => {
    set({ isRouting: routing });
  }
}));