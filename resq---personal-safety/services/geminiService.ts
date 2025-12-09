import { GoogleGenAI, Type } from "@google/genai";
import { LocationData, AISafetyAnalysis, SafetyReport } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-2.5-flash';

export const analyzeSafetyContext = async (
  location: LocationData, 
  timeOfDay: string, 
  recentReports: string[],
  weatherCondition: string,
  trafficDensity: string
): Promise<AISafetyAnalysis> => {
  
  const prompt = `
    Analyze personal safety at (${location.latitude}, ${location.longitude}).
    Context: Time ${timeOfDay}, Weather ${weatherCondition}, Traffic ${trafficDensity}.
    Recent Reports: ${JSON.stringify(recentReports)}.
    
    Logic:
    - Harassment/Theft reports = High Risk.
    - Dark/Quiet = Moderate Risk.
    - Crowd/Police = Low Risk.
    
    Return JSON:
    {
      "safetyScore": number (0-100),
      "riskLevel": "LOW"|"MODERATE"|"HIGH"|"CRITICAL",
      "summary": "Short advice string",
      "safePlaces": ["Place 1", "Place 2"]
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            safetyScore: { type: Type.NUMBER },
            riskLevel: { type: Type.STRING, enum: ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'] },
            summary: { type: Type.STRING },
            safePlaces: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });

    return JSON.parse(response.text || '{}') as AISafetyAnalysis;
  } catch (error) {
    console.error("AI Safety Analysis Failed", error);
    return {
      safetyScore: 75,
      riskLevel: 'MODERATE',
      summary: "AI connection unstable. Exercise caution.",
      safePlaces: ["Police Station", "Hospital", "24/7 Store"]
    };
  }
};

export const fetchLocalIncidents = async (
    location: LocationData
): Promise<SafetyReport[]> => {
    // Generates REALISTIC mock data based on the specific location context
    // This simulates a database query to a crime API
    const prompt = `
        Generate 3 realistic, distinct safety reports for the immediate area around coordinates ${location.latitude}, ${location.longitude}.
        The reports should feel like real-time community submissions.
        Vary the types: 'harassment', 'theft', 'suspicious', 'lighting', 'safe'.
        Timestamps should be within the last 2 hours relative to now (${Date.now()}).
        
        Return JSON Array of objects:
        {
            "id": "string",
            "type": "harassment" | "theft" | "lighting" | "suspicious" | "safe",
            "location": { "lat": number, "lng": number }, (vary slightly from center)
            "timestamp": number,
            "description": "Short description e.g. 'Group of men loitering'",
            "severity": "low" | "medium" | "high"
        }
    `;

    try {
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            id: { type: Type.STRING },
                            type: { type: Type.STRING, enum: ['harassment', 'theft', 'lighting', 'suspicious', 'safe'] },
                            location: { 
                                type: Type.OBJECT, 
                                properties: { lat: { type: Type.NUMBER }, lng: { type: Type.NUMBER } } 
                            },
                            timestamp: { type: Type.NUMBER },
                            description: { type: Type.STRING },
                            severity: { type: Type.STRING, enum: ['low', 'medium', 'high'] }
                        }
                    }
                }
            }
        });
        
        const data = JSON.parse(response.text || '[]');
        return data as SafetyReport[];
    } catch (e) {
        console.error("Failed to fetch incidents", e);
        return [];
    }
};

export const getSmartRouteSuggestion = async (
  origin: string,
  destination: string
): Promise<{ routeDescription: string; safetyNote: string }> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Suggest a safe walking route strategy from "${origin}" to "${destination}". 
      Prioritize main roads, well-lit areas. Brief (max 30 words).`
    });
    
    return {
      routeDescription: response.text || "Follow main roads.",
      safetyNote: "AI suggests avoiding unlit shortcuts."
    };
  } catch (e) {
    return {
      routeDescription: "Proceed via main avenue.",
      safetyNote: "Connection offline. Use standard map."
    };
  }
};
