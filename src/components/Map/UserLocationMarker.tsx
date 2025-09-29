import React from 'react';
import { CircleMarker, Tooltip } from 'react-leaflet';

interface Props {
  position: [number, number];
  accuracy?: number;
}

const UserLocationMarker: React.FC<Props> = ({ position, accuracy }) => {
  const [lat, lng] = position;

  return (
    <>
      {/* Accuracy circle */}
      {accuracy && (
        <CircleMarker
          center={[lat, lng]}
          pathOptions={{
            radius: accuracy,
            fillColor: 'rgba(59, 130, 246, 0.2)',
            fillOpacity: 0.2,
            color: 'rgba(59, 130, 246, 0.5)',
            weight: 1,
          }}
        />
      )}
      
      {/* User location marker */}
      <CircleMarker
        center={[lat, lng]}
        pathOptions={{
          radius: 8,
          fillColor: '#3b82f6',
          fillOpacity: 0.8,
          color: '#ffffff',
          weight: 2,
        }}
      >
        <Tooltip>
          <div className="text-xs font-medium">You are here</div>
        </Tooltip>
      </CircleMarker>
    </>
  );
};

export default UserLocationMarker;
