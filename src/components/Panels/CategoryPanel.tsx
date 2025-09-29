import React, { useState } from 'react';
import { useVenueStore } from '../../stores/venueStore';
import { CATEGORIES } from '../../types/venue';
import VenueList from './VenueList';
import { X } from 'lucide-react';

const CategoryPanel: React.FC = () => {
  const {
    selectedCategory,
    setSelectedCategory,
    filteredVenues
  } = useVenueStore();
  
  const [isOpen, setIsOpen] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // Color helpers to ensure readable text against category backgrounds
  const hexToRgb = (hex: string) => {
    const h = hex.replace('#', '');
    const bigint = parseInt(h, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return { r, g, b };
  };

  const getLuminance = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    const srgb = [r, g, b].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
  };

  const contrastColor = (hex: string) => {
    // return black for light bg, white for dark bg
    return getLuminance(hex) > 0.5 ? '#000000' : '#ffffff';
  };

  const rgba = (hex: string, alpha: number) => {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const doga = CATEGORIES.find(c => c.id === 'doga') || { color: '#96CEB4' };
  const dogaTextColor = contrastColor(doga.color);

  const handleCategorySelect = (categoryId: string) => {
    if (selectedCategory === categoryId) {
      setSelectedCategory(null);
      setExpandedCategory(null);
    } else {
      setSelectedCategory(categoryId);
      setExpandedCategory(categoryId);
    }
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
    setExpandedCategory(null);
    setSelectedCategory(null);
  };

  const currentCategory = CATEGORIES.find(c => c.id === expandedCategory) || null;

  return (
    <>
      {/* Kategori butonları */}
      <div className="absolute bottom-6 left-4 right-4 z-40">
        <div className="glass rounded-2xl p-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                onClick={() => handleCategorySelect(category.id)}
                className={`
                  flex flex-col items-center p-4 rounded-xl transition-all duration-200
                  ${selectedCategory === category.id
                    ? 'border-2 border-white/50 scale-105'
                    : 'border border-white/20 hover:scale-102'
                  }
                `}
                style={{
                  backgroundColor: selectedCategory === category.id
                    ? rgba(category.color, 0.32)
                    : rgba(category.color, 0.12),
                  boxShadow: selectedCategory === category.id
                    ? `0 0 20px ${rgba(category.color, 0.25)}`
                    : 'none',
                  color: contrastColor(category.color),
                  textShadow: selectedCategory === category.id
                    ? '0 2px 6px rgba(0,0,0,0.55)'
                    : '0 1px 3px rgba(0,0,0,0.45)',
                  borderColor: selectedCategory === category.id
                    ? rgba(category.color, 0.95)
                    : rgba(category.color, 0.6),
                  borderWidth: selectedCategory === category.id ? '2px' : '1px',
                  borderStyle: 'solid'
                }}
              >
                <span className="text-2xl mb-1 font-bold">{category.icon}</span>
                <span
                  className="text-sm font-semibold"
                  style={{ color: expandedCategory ? contrastColor(category.color) : dogaTextColor }}
                >
                  {category.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Venue listesi paneli */}
      {isOpen && expandedCategory && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/50 z-50"
            onClick={handleClose}
          />
          
          {/* Panel */}
          <div className="fixed bottom-0 left-0 right-0 z-50 transform transition-transform duration-300 ease-out">
            <div className="glass rounded-t-3xl max-h-[70vh] overflow-hidden">
              {/* Panel başlığı */}
              <div className="flex items-center justify-between p-4 border-b border-white/20">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">
                    {CATEGORIES.find(c => c.id === expandedCategory)?.icon}
                  </span>
                  <div>
                    <h2
                      className="text-xl font-bold"
                      style={{ color: currentCategory ? currentCategory.color : '#ffffff' }}
                    >
                      {currentCategory?.name}
                    </h2>
                    <p
                      className="text-sm"
                      style={{ color: currentCategory ? rgba(currentCategory.color, 0.9) : 'rgba(255,255,255,0.7)' }}
                    >
                      {filteredVenues.length} mekan bulundu
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleClose}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>

              {/* Venue listesi */}
              <div className="overflow-y-auto max-h-[50vh]">
                <VenueList venues={filteredVenues} textColor="#000000" />
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default CategoryPanel;