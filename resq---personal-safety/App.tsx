import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppMode, LocationData, SafetyReport, AISafetyAnalysis, EvidenceItem } from './types';
import DisguiseCalculator from './components/DisguiseCalculator';
import FakeCall from './components/FakeCall';
import MapVisual from './components/MapVisual';
import { analyzeSafetyContext, getSmartRouteSuggestion, fetchLocalIncidents } from './services/geminiService';
import { sendSOSAlert, analyzeAudioSegment, uploadEvidence } from './services/backendService';

const App: React.FC = () => {
  // State
  const [mode, setMode] = useState<AppMode>(AppMode.NORMAL);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [sosActive, setSosActive] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AISafetyAnalysis | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState("System Normal");
  const [reports, setReports] = useState<SafetyReport[]>([]);
  const [routeSuggestion, setRouteSuggestion] = useState<string>("");

  // Views
  const [view, setView] = useState<'HOME' | 'MAP'>('HOME');

  // Reporting
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportType, setReportType] = useState<SafetyReport['type']>('suspicious');

  // Settings
  const [autoSosEnabled, setAutoSosEnabled] = useState(false);
  const [sensorsActive, setSensorsActive] = useState(false);

  // Network & Evidence Queue
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [evidenceQueue, setEvidenceQueue] = useState<EvidenceItem[]>([]);
  const [uploadStatus, setUploadStatus] = useState("Idle");

  // Notifications
  const [communityAlert, setCommunityAlert] = useState<string | null>(null);

  // Simulated Environment Data
  const [weather, setWeather] = useState("...");
  const [traffic, setTraffic] = useState("...");

  // Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const sosActiveRef = useRef(sosActive);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
      sosActiveRef.current = sosActive;
  }, [sosActive]);

  // --- Initialization & Logic (Kept from previous version) ---
  
  // Network Listeners
  useEffect(() => {
    const handleOnline = () => { setIsOnline(true); processEvidenceQueue(); };
    const handleOffline = () => { setIsOnline(false); };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
    };
  }, [evidenceQueue]);

  // Voice & Sensors
  useEffect(() => {
      if (sensorsActive) {
          const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
          if (SpeechRecognition) {
              const recognition = new SpeechRecognition();
              recognition.continuous = true;
              recognition.interimResults = false;
              recognition.lang = 'en-US';
              recognition.onresult = (event: any) => {
                  const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
                  if (!sosActiveRef.current && (transcript.includes('help') || transcript.includes('sos'))) triggerSOS();
              };
              try { recognition.start(); recognitionRef.current = recognition; } catch (e) {}
          }
      } else {
          if (recognitionRef.current) { recognitionRef.current.stop(); recognitionRef.current = null; }
      }
  }, [sensorsActive]);

  const initSensors = async () => {
    try {
      setSensorsActive(true);
      navigator.geolocation.watchPosition(
        (pos) => setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy, timestamp: pos.timestamp }),
        null, { enableHighAccuracy: true }
      );
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      microphone.connect(analyser); analyser.connect(processor); processor.connect(audioContext.destination);
      processor.onaudioprocess = () => {
         // Placeholder for processing loop
      };
      if ((window as any).DeviceMotionEvent) window.addEventListener('devicemotion', handleMotion);
    } catch (e) {
      console.error(e);
      setSensorsActive(false);
    }
  };

  const handleMotion = useCallback((event: DeviceMotionEvent) => {
    const acc = event.accelerationIncludingGravity;
    if (!acc) return;
    const total = Math.sqrt((acc.x||0)**2 + (acc.y||0)**2 + (acc.z||0)**2);
    if (total > 25) {
        setShakeCount(p => {
            if (p + 1 > 3) { triggerSOS(); return 0; }
            return p + 1;
        });
        setTimeout(() => setShakeCount(0), 1000);
    }
  }, []);

  // Data Fetching
  useEffect(() => {
      const load = async () => {
          if (location && reports.length === 0) {
              const incidents = await fetchLocalIncidents(location);
              setReports(incidents);
              setWeather(['Clear', 'Rain', 'Fog'][Math.floor(Math.random()*3)]);
              setTraffic(['High', 'Med', 'Low'][Math.floor(Math.random()*3)]);
          }
      };
      load();
  }, [location]);

  useEffect(() => {
    if (location && !aiAnalysis && weather !== "...") {
        const runAI = async () => {
            const res = await analyzeSafetyContext(location, new Date().toLocaleTimeString(), [], weather, traffic);
            setAiAnalysis(res);
        };
        runAI();
    }
  }, [location, aiAnalysis, weather]);

  // Evidence
  const addToEvidenceQueue = (blob: Blob) => {
      const item: EvidenceItem = { id: Date.now().toString(), blob, timestamp: Date.now(), status: 'pending' };
      setEvidenceQueue(p => [...p, item]);
      if (navigator.onLine) uploadItem(item);
  };

  const uploadItem = async (item: EvidenceItem) => {
      setUploadStatus("Uploading...");
      const ok = await uploadEvidence(item.blob, item.id);
      setEvidenceQueue(p => p.map(i => i.id === item.id ? { ...i, status: ok ? 'uploaded' : 'failed' } : i));
      setUploadStatus(ok ? "Sent" : "Retrying");
  };

  const processEvidenceQueue = () => evidenceQueue.forEach(i => (i.status === 'pending' || i.status === 'failed') && uploadItem(i));

  // Actions
  const triggerSOS = async () => {
    if (sosActiveRef.current) return;
    setSosActive(true);
    setMode(AppMode.SOS);
    if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 1000]);
    startRecordingEvidence();
    try {
        await sendSOSAlert(location!, ["+919999999999"]);
    } catch {
        const msg = `SOS! Location: https://maps.google.com/?q=${location?.latitude},${location?.longitude}`;
        window.location.href = `sms:+919999999999?body=${encodeURIComponent(msg)}`;
    }
  };

  const startRecordingEvidence = () => {
      if (!streamRef.current) return;
      const rec = new MediaRecorder(streamRef.current);
      mediaRecorderRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = e => e.data.size > 0 && chunksRef.current.push(e.data);
      rec.onstop = () => {
          addToEvidenceQueue(new Blob(chunksRef.current, { type: 'audio/webm' }));
          chunksRef.current = [];
          if (sosActiveRef.current) rec.start();
      };
      rec.start();
      setInterval(() => sosActiveRef.current && rec.state === 'recording' && rec.stop(), 5000);
  };

  const cancelSOS = () => {
    setSosActive(false);
    setMode(AppMode.NORMAL);
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
  };

  // --- New UI Render ---

  if (mode === AppMode.DISGUISE) return <DisguiseCalculator onUnlock={() => setMode(AppMode.NORMAL)} />;
  if (mode === AppMode.FAKE_CALL) return <FakeCall onEndCall={() => setMode(AppMode.NORMAL)} />;

  const isNight = mode === AppMode.NIGHT;

  return (
    <div className={`h-screen flex flex-col relative overflow-hidden font-sans
        ${isNight ? 'bg-resq-black text-white' : 'bg-white text-gray-900'}`}>
      
      {/* 1. Header: Minimal */}
      <header className="px-6 py-4 flex justify-between items-center z-20">
        <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-white text-lg
                ${isOnline ? 'bg-resq-black dark:bg-white dark:text-black' : 'bg-orange-500'}`}>
                R
            </div>
            <h1 className="text-xl font-bold tracking-tight">ResQ</h1>
        </div>
        <div className="flex gap-4">
            <button onClick={() => setMode(prev => prev === AppMode.NIGHT ? AppMode.NORMAL : AppMode.NIGHT)} 
                className="opacity-60 hover:opacity-100 transition-opacity">
                <span className="material-icons-round">{isNight ? 'light_mode' : 'dark_mode'}</span>
            </button>
            <button onClick={() => setMode(AppMode.DISGUISE)} className="opacity-60 hover:opacity-100 transition-opacity">
                <span className="material-icons-round">visibility_off</span>
            </button>
        </div>
      </header>

      {/* 2. Main Canvas */}
      <main className="flex-1 flex flex-col relative px-6 z-10 overflow-y-auto">
        
        {/* Safety Status Pill */}
        <div className="flex justify-center mb-8">
            <div className={`px-4 py-2 rounded-full flex items-center gap-2 shadow-sm border transition-all
                ${aiAnalysis?.riskLevel === 'HIGH' ? 'bg-red-50 border-red-200 text-red-600' : 
                  aiAnalysis?.riskLevel === 'MODERATE' ? 'bg-yellow-50 border-yellow-200 text-yellow-700' : 
                  'bg-green-50 border-green-200 text-green-700'}`}>
                <div className={`w-2 h-2 rounded-full animate-pulse ${
                    aiAnalysis?.riskLevel === 'HIGH' ? 'bg-red-500' : 
                    aiAnalysis?.riskLevel === 'MODERATE' ? 'bg-yellow-500' : 'bg-green-500'
                }`}></div>
                <span className="text-sm font-bold tracking-wide uppercase">
                    {aiAnalysis?.summary ? aiAnalysis.riskLevel + ' RISK' : 'ANALYZING...'}
                </span>
            </div>
        </div>

        {/* SOS Button - The Hero */}
        <div className="flex-1 flex flex-col items-center justify-center min-h-[300px]">
            <button 
                onClick={triggerSOS}
                className="relative group w-64 h-64 flex items-center justify-center focus:outline-none"
            >
                <div className="absolute inset-0 bg-resq-red rounded-full opacity-20 animate-ping-slow group-hover:opacity-30"></div>
                <div className="absolute inset-4 bg-resq-red rounded-full opacity-10 animate-pulse group-hover:opacity-20"></div>
                <div className="relative w-48 h-48 bg-resq-red rounded-full shadow-2xl shadow-red-500/40 flex flex-col items-center justify-center text-white transform transition-transform group-active:scale-95">
                    <span className="material-icons-round text-5xl mb-1">sos</span>
                    <span className="text-2xl font-black tracking-widest">HELP</span>
                </div>
            </button>
            <p className="mt-6 text-sm opacity-50 font-medium text-center max-w-[200px]">
                {sosActive ? 'SENDING ALERTS...' : 'TAP FOR EMERGENCY'}
            </p>
        </div>

        {/* Quick Tools Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
            
            {/* Map Toggle */}
            <button onClick={() => setView('MAP')} 
                className={`p-4 rounded-2xl flex flex-col items-start gap-2 border transition-all
                ${isNight ? 'bg-resq-dark border-gray-800 hover:bg-gray-800' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg dark:bg-blue-900/30 dark:text-blue-400">
                    <span className="material-icons-round">map</span>
                </div>
                <div className="text-left">
                    <p className="font-bold text-sm">Safety Map</p>
                    <p className="text-xs opacity-60">{reports.length} Reports</p>
                </div>
            </button>

            {/* Fake Call */}
            <button onClick={() => setMode(AppMode.FAKE_CALL)}
                className={`p-4 rounded-2xl flex flex-col items-start gap-2 border transition-all
                ${isNight ? 'bg-resq-dark border-gray-800 hover:bg-gray-800' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                <div className="p-2 bg-purple-100 text-purple-600 rounded-lg dark:bg-purple-900/30 dark:text-purple-400">
                    <span className="material-icons-round">call</span>
                </div>
                <div className="text-left">
                    <p className="font-bold text-sm">Fake Call</p>
                    <p className="text-xs opacity-60">Distraction</p>
                </div>
            </button>

            {/* Smart Route */}
            <button onClick={async () => {
                   const r = await getSmartRouteSuggestion("Here", "Home");
                   setRouteSuggestion(r.routeDescription);
                }} 
                className={`p-4 rounded-2xl flex flex-col items-start gap-2 border transition-all
                ${isNight ? 'bg-resq-dark border-gray-800 hover:bg-gray-800' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                <div className="p-2 bg-green-100 text-green-600 rounded-lg dark:bg-green-900/30 dark:text-green-400">
                    <span className="material-icons-round">alt_route</span>
                </div>
                <div className="text-left w-full">
                    <p className="font-bold text-sm">Safe Route</p>
                    <p className="text-xs opacity-60 truncate">{routeSuggestion || "Find Path"}</p>
                </div>
            </button>

            {/* Sensors Toggle */}
            <button onClick={() => !sensorsActive && initSensors()}
                className={`p-4 rounded-2xl flex flex-col items-start gap-2 border transition-all
                ${sensorsActive ? 'border-green-500 ring-1 ring-green-500' : 'border-gray-200'}
                ${isNight ? 'bg-resq-dark hover:bg-gray-800' : 'bg-white hover:border-gray-300'}`}>
                <div className={`p-2 rounded-lg transition-colors ${sensorsActive ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    <span className="material-icons-round">sensors</span>
                </div>
                <div className="text-left">
                    <p className="font-bold text-sm">Auto-Protect</p>
                    <p className="text-xs opacity-60">{sensorsActive ? 'Active' : 'Off'}</p>
                </div>
            </button>
        </div>

      </main>

      {/* MAP MODAL (Full Screen Overlay) */}
      {view === 'MAP' && (
        <div className="fixed inset-0 z-30 bg-white dark:bg-resq-black flex flex-col animate-[fadeIn_0.2s_ease-out]">
            <div className="px-6 py-4 flex justify-between items-center border-b dark:border-gray-800">
                <h2 className="font-bold text-lg">Area Risk Map</h2>
                <button onClick={() => setView('HOME')} className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full">
                    <span className="material-icons-round">close</span>
                </button>
            </div>
            <div className="flex-1 relative">
                 <MapVisual 
                    riskLevel={aiAnalysis?.riskLevel || 'LOW'} 
                    reports={reports} 
                    isNightMode={isNight}
                    userLocation={location && {lat: location.latitude, lng: location.longitude}}
                />
                
                {/* Map Controls */}
                <div className="absolute bottom-6 left-6 right-6">
                    <div className="bg-white dark:bg-resq-dark p-4 rounded-2xl shadow-xl border dark:border-gray-700">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <p className="font-bold text-sm">{weather}, {traffic} Traffic</p>
                                <p className="text-xs opacity-60">AI Context</p>
                            </div>
                            <div className="text-right">
                                <p className="font-bold text-sm text-resq-blue">{aiAnalysis?.safetyScore || '--'}%</p>
                                <p className="text-xs opacity-60">Safety Score</p>
                            </div>
                        </div>
                        <button 
                            onClick={() => setShowReportModal(true)}
                            className="w-full py-3 bg-resq-red text-white font-bold rounded-xl shadow-lg shadow-red-500/20 active:scale-95 transition-transform"
                        >
                            REPORT DANGER HERE
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* SOS Active Overlay */}
      {sosActive && (
        <div className="fixed inset-0 z-50 bg-resq-red flex flex-col items-center justify-center text-white animate-pulse-fast">
             <span className="material-icons-round text-9xl mb-6">warning</span>
             <h1 className="text-6xl font-black mb-2 tracking-tighter">SOS SENT</h1>
             <p className="text-xl font-medium mb-12 text-center opacity-90 px-8">
                 {isOnline ? 'Authorities & Contacts Notified' : 'SMS Fallback Triggered'}
             </p>
             <button onClick={cancelSOS} className="px-10 py-4 bg-white text-resq-red font-black text-lg rounded-full shadow-2xl hover:scale-105 transition-transform">
                I AM SAFE
             </button>
        </div>
      )}

      {/* Simple Report Modal */}
      {showReportModal && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6 backdrop-blur-sm">
              <div className="bg-white dark:bg-resq-dark w-full max-w-sm rounded-3xl p-6 shadow-2xl">
                  <h3 className="font-bold text-xl mb-6 text-center">What's happening?</h3>
                  <div className="grid grid-cols-2 gap-3 mb-6">
                      {['suspicious', 'harassment', 'theft', 'poor lighting'].map(t => (
                          <button key={t} onClick={() => setReportType(t as any)}
                            className={`p-4 rounded-xl font-bold text-sm capitalize transition-colors
                            ${reportType === t ? 'bg-resq-red text-white' : 'bg-gray-100 dark:bg-gray-800 dark:text-gray-300'}`}>
                              {t}
                          </button>
                      ))}
                  </div>
                  <div className="flex gap-4">
                      <button onClick={() => setShowReportModal(false)} className="flex-1 py-3 font-bold opacity-50">Cancel</button>
                      <button onClick={() => { setShowReportModal(false); setReports(p => [...p, {id:Date.now().toString(), type: reportType, location: { lat: location!.latitude, lng: location!.longitude }, timestamp: Date.now(), description: 'User Report', severity: 'high'}])}} 
                        className="flex-1 py-3 bg-resq-black dark:bg-white dark:text-black text-white rounded-xl font-bold">
                        Confirm
                      </button>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default App;