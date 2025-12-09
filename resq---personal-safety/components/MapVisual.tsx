import React from 'react';
import { SafetyReport } from '../types';

interface Props {
  riskLevel: string;
  reports: SafetyReport[];
  isNightMode: boolean;
  userLocation: { lat: number, lng: number } | null;
}

const MapVisual: React.FC<Props> = ({ riskLevel, reports, isNightMode, userLocation }) => {
  // Center is always 50,50 in percentage for the user
  
  const getPosition = (loc: { lat: number, lng: number } | undefined) => {
      if (!loc || !userLocation) return { top: '50%', left: '50%' };
      // Simple projection: 1 degree approx 111km. We want a zoom level of ~500m.
      // 0.005 degrees ~ 500m.
      const scale = 2000; // Multiplier to spread points out
      const dLat = (loc.lat - userLocation.lat) * scale;
      const dLng = (loc.lng - userLocation.lng) * scale;
      
      // Clamp to view
      const x = Math.min(Math.max(50 + dLng, 10), 90);
      const y = Math.min(Math.max(50 - dLat, 10), 90); // Y is inverted in CSS
      
      return { left: `${x}%`, top: `${y}%` };
  };

  return (
    <div className={`relative w-full h-72 overflow-hidden rounded-xl shadow-inner border transition-colors duration-500
      ${isNightMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
      
      {/* Grid Lines */}
      <svg className="absolute inset-0 w-full h-full opacity-20" width="100%" height="100%">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke={isNightMode ? "#fff" : "#000"} strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      {/* Radar Scan Effect (Danger Zone) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full border border-red-500/30 opacity-50 animate-ping-slow pointer-events-none"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full border border-red-500/50 opacity-80 animate-ping pointer-events-none"></div>

      {/* User Marker */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center">
          <div className="w-4 h-4 bg-blue-500 rounded-full ring-4 ring-blue-500/30 animate-pulse"></div>
          <span className="mt-1 text-[10px] font-bold bg-black/50 text-white px-1 rounded backdrop-blur-sm">YOU</span>
      </div>

      {/* Dynamic Report Markers */}
      {reports.map((report) => {
          if (!report.location) return null;
          const pos = getPosition(report.location);
          const isSafe = report.type === 'safe';
          return (
            <div 
                key={report.id}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 z-10 group cursor-pointer"
                style={pos}
            >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-125
                    ${isSafe ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600 animate-bounce'}`}
                    style={{ animationDuration: '3s' }}
                >
                    <span className="material-icons-round text-sm">
                        {report.type === 'theft' ? 'local_police' : 
                         report.type === 'harassment' ? 'campaign' :
                         report.type === 'lighting' ? 'lightbulb' : 
                         report.type === 'suspicious' ? 'visibility' : 'verified'}
                    </span>
                </div>
                
                {/* Tooltip */}
                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-32 bg-gray-900 text-white text-xs p-2 rounded hidden group-hover:block z-50 text-center pointer-events-none">
                    <p className="font-bold capitalize">{report.type}</p>
                    <p className="opacity-80 text-[10px]">{report.description}</p>
                    <p className="opacity-60 text-[8px] mt-1">{new Date(report.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p>
                </div>
            </div>
          );
      })}
      
      {/* Radar Overlay */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none opacity-30">
          <div className="w-[200%] h-[200%] absolute -top-1/2 -left-1/2 bg-gradient-to-r from-transparent via-green-500/10 to-transparent rotate-45 animate-[spin_4s_linear_infinite]"></div>
      </div>
    </div>
  );
};

export default MapVisual;