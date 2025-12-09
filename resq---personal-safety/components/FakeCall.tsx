import React, { useEffect, useRef } from 'react';
import { AppMode } from '../types';

interface Props {
  onEndCall: () => void;
}

const FakeCall: React.FC<Props> = ({ onEndCall }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Simulate ringtone
    // Note: Browsers require interaction to play audio usually, but if this is triggered by a button press, it works.
    // Using a placeholder sound or oscillation would be better in prod.
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    // Ringtone pattern
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(800, now);
    gain.gain.setValueAtTime(1, now);
    
    // Simple beeping pattern
    gain.gain.setValueAtTime(0, now + 0.5);
    gain.gain.setValueAtTime(1, now + 1.0);
    gain.gain.setValueAtTime(0, now + 1.5);
    
    osc.start(now);
    osc.stop(now + 4); // Ring for 4 seconds

    return () => {
      osc.disconnect();
      ctx.close();
    }
  }, []);

  return (
    <div className="fixed inset-0 bg-gray-900 text-white z-50 flex flex-col items-center justify-between py-16 bg-[url('https://picsum.photos/800/1200?blur=10')] bg-cover bg-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm"></div>
      
      <div className="relative z-10 flex flex-col items-center mt-12">
        <div className="w-24 h-24 rounded-full bg-gray-300 mb-4 flex items-center justify-center overflow-hidden">
             <span className="material-icons-round text-6xl text-gray-500">person</span>
        </div>
        <h2 className="text-4xl font-light">Dad</h2>
        <p className="text-lg opacity-80 mt-2">Mobile</p>
      </div>

      <div className="relative z-10 w-full px-12 pb-12">
        <div className="flex justify-between items-center w-full">
          <div className="flex flex-col items-center gap-2">
            <button className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center animate-pulse">
              <span className="material-icons-round text-3xl">alarm</span>
            </button>
            <span className="text-sm">Remind Me</span>
          </div>
           <div className="flex flex-col items-center gap-2">
            <button className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
              <span className="material-icons-round text-3xl">message</span>
            </button>
            <span className="text-sm">Message</span>
          </div>
        </div>

        <div className="flex justify-between items-center w-full mt-20">
          <button 
            onClick={onEndCall}
            className="w-20 h-20 rounded-full bg-red-500 flex items-center justify-center shadow-lg transform hover:scale-105 transition-all"
          >
            <span className="material-icons-round text-4xl">call_end</span>
          </button>

          <button 
            onClick={onEndCall}
            className="w-20 h-20 rounded-full bg-green-500 flex items-center justify-center shadow-lg transform hover:scale-105 transition-all animate-bounce"
          >
            <span className="material-icons-round text-4xl">call</span>
          </button>
        </div>
        
        <div className="text-center mt-8 text-sm opacity-60">
            Swipe up to decline
        </div>
      </div>
    </div>
  );
};

export default FakeCall;
