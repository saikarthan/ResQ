export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export interface SafetyReport {
  id: string;
  type: 'harassment' | 'theft' | 'lighting' | 'suspicious' | 'safe';
  location: { lat: number; lng: number };
  timestamp: number;
  description: string;
  severity: 'low' | 'medium' | 'high';
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  isEmergency: boolean;
}

export enum AppMode {
  NORMAL = 'NORMAL',
  DISGUISE = 'DISGUISE', // Calculator
  SOS = 'SOS',
  NIGHT = 'NIGHT',
  FAKE_CALL = 'FAKE_CALL'
}

export interface AISafetyAnalysis {
  safetyScore: number; // 0-100
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  summary: string;
  safePlaces: string[];
}

export interface EvidenceItem {
    id: string;
    blob: Blob;
    timestamp: number;
    status: 'pending' | 'uploading' | 'uploaded' | 'failed';
}