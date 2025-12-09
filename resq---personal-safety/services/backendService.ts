import { LocationData } from '../types';

// Simulates the Node.js /api/sos endpoint described in the architecture
export const sendSOSAlert = async (location: LocationData, contacts: string[]): Promise<{ success: boolean; message: string }> => {
  // Simulate network latency
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Check for offline status (browser API)
  if (!navigator.onLine) {
    throw new Error("Network Offline");
  }

  // Simulate success
  console.log(`[Backend] SOS Alert sent to ${contacts.length} contacts via Twilio. Location: ${location.latitude}, ${location.longitude}`);
  return { success: true, message: "Emergency contacts notified via Cloud API." };
};

// Simulates the Python FastAPI /analyze/audio endpoint
// Returns a danger score (0.0 - 1.0) and boolean flag
export const analyzeAudioSegment = async (audioBlob: Blob): Promise<{ danger: boolean; score: number }> => {
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Simulation Logic: 
  // In a real app, we'd POST the blob to the Python service.
  // Here, we simulate a random 'danger' spike if the blob size is large (loud noise)
  // or purely random for demonstration purposes.
  
  const isLoud = audioBlob.size > 50000; // Arbitrary threshold for demo
  const randomFactor = Math.random();
  
  // 5% chance of false positive danger in demo mode to show the feature working
  const isDanger = isLoud || randomFactor > 0.95; 
  
  return { 
    danger: isDanger, 
    score: isDanger ? 0.95 : 0.1 
  };
};

// Simulates secure evidence upload to S3/Cloud Storage
export const uploadEvidence = async (file: Blob, fileId: string): Promise<boolean> => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    if (!navigator.onLine) {
        return false;
    }
    
    console.log(`[Cloud] Evidence ${fileId} uploaded successfully (${file.size} bytes).`);
    return true;
}