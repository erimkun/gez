import React from 'react';

const LoadingSpinner: React.FC = () => {
  return (
    <div className="fixed inset-0 bg-gray-900 flex items-center justify-center z-50">
      <div className="glass p-8 rounded-2xl flex flex-col items-center space-y-4">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-200 rounded-full animate-spin"></div>
          <div className="absolute top-0 left-0 w-16 h-16 border-4 border-blue-500 rounded-full animate-spin border-t-transparent"></div>
        </div>
        <div className="text-white text-lg font-medium">
          Harita yükleniyor...
        </div>
        <div className="text-white/70 text-sm text-center">
          Konum bilgileri alınıyor ve<br />
          mekanlar hazırlanıyor
        </div>
      </div>
    </div>
  );
};

export default LoadingSpinner;