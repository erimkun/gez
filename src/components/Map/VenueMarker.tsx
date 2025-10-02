import { memo, useMemo } from 'react';
import { Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Venue } from '../../types/venue.ts';
import VenuePopup from '../UI/VenuePopup';

type IconPreset = {
  emoji: string;
  color: string;
  size?: number;
};

const ICON_PRESETS: Record<string, IconPreset> = {
  eglence: { emoji: '🎭', color: '#ff6b6b' },
  'sinema salonu': { emoji: '🎬', color: '#ff6b6b' },
  tiyatro: { emoji: '🎭', color: '#ff9ff3' },
  'konser': { emoji: '🎵', color: '#7c4dff' },
  'alisveris merkezi': { emoji: '🛍️', color: '#45b7d1' },
  'etkinlik mekani': { emoji: '🎉', color: '#ff9ff3' },
  'kultur-sanat': { emoji: '🎨', color: '#4ecdc4' },
  'muze': { emoji: '🏛️', color: '#4ecdc4' },
  'tarihi': { emoji: '🏰', color: '#54a0ff' },
  yemek: { emoji: '🍽️', color: '#ff9f43', size: 18 },
  restoran: { emoji: '🍽️', color: '#ff9f43', size: 18 },
  kafe: { emoji: '☕', color: '#ff9f43', size: 18 },
  cafe: { emoji: '☕', color: '#ff9f43', size: 18 },
  lokanta: { emoji: '🍲', color: '#ff9f43', size: 18 },
  'fast food': { emoji: '🍔', color: '#ff9f43', size: 18 },
  'kultur': { emoji: '🎨', color: '#4ecdc4' },
  doga: { emoji: '🌳', color: '#96ceb4' },
  park: { emoji: '🌲', color: '#1dd1a1' },
  plaj: { emoji: '🏖️', color: '#2e86de' },
  default: { emoji: '📍', color: '#5f27cd' }
};

const DEFAULT_SIZE = 28;
const SELECTED_MULTIPLIER = 1.15;

const chooseIconPreset = (category: string): IconPreset => {
  const key = category.toLowerCase();
  for (const [matchKey, preset] of Object.entries(ICON_PRESETS)) {
    if (key.includes(matchKey)) {
      return preset;
    }
  }
  return ICON_PRESETS.default;
};

// Fix for default markers in react-leaflet
;(L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl = undefined; // avoid broken default icon URL in some bundlers
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icon creator based on category
const createCustomIcon = (category: string, selected = false) => {
  const preset = chooseIconPreset(category);
  const baseSize = preset.size ?? DEFAULT_SIZE;
  const size = selected ? Math.round(baseSize * SELECTED_MULTIPLIER) : baseSize;
  const fontSize = Math.max(12, Math.round(size * 0.6));
  const finalColor = preset.color;
  const emoji = preset.emoji;

  const borderWidth = 2;
  const totalSize = size + borderWidth;

  return L.divIcon({
    html: `<div style="
      background-color: ${finalColor};
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
      border: ${borderWidth}px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: ${fontSize}px;
      line-height: 1;
    ">${emoji}</div>`,
    className: 'custom-venue-marker',
    iconSize: [totalSize, totalSize],
    iconAnchor: [Math.floor(totalSize / 2), Math.floor(totalSize / 2)],
  });
};

interface Props {
  venue: Venue;
  onClick?: (venue: Venue) => void;
  isSelected?: boolean;
}

const VenueMarkerComponent: React.FC<Props> = ({ venue, onClick, isSelected }) => {
  const map = useMap();
  const customIcon = useMemo(
    () => createCustomIcon(venue.category, Boolean(isSelected)),
    [venue.category, isSelected]
  );

  const handleClick = () => {
    onClick?.(venue);
  };

  const handleClose = () => {
    map.closePopup();
  };

  return (
    <Marker
      position={[venue.coordinates[0], venue.coordinates[1]]}
      // @ts-expect-error: icon prop typing mismatch between react-leaflet and leaflet types
      icon={customIcon}
      eventHandlers={{
        click: handleClick,
      }}
    >
      <Popup>
        <VenuePopup
          venue={venue}
          onClose={handleClose}
        />
      </Popup>
    </Marker>
  );
};

const VenueMarker = memo(
  VenueMarkerComponent,
  (prev, next) =>
    prev.venue.id === next.venue.id &&
    prev.isSelected === next.isSelected &&
    prev.onClick === next.onClick
);

export default VenueMarker;
