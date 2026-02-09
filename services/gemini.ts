
import { GoogleGenAI, Type } from "@google/genai";
import { JournalEntry } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function parseJournalEntry(text: string, referenceDate: string): Promise<JournalEntry[]> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are a professional journal parser. 
    Reference Date (Current focus): ${referenceDate}
    
    Task: Extract all activities from the following transcript. 
    Important: 
    1. Resolve relative dates like 'yesterday', 'today', 'last Monday' based on the Reference Date.
    2. If no date is specified, default to the Reference Date.
    3. Extract startTime, endTime (estimate if vague, e.g., 'morning' = 09:00-10:00), activity name, and a category.
    4. Handle both English and Mandarin Chinese input.
    
    Transcript: "${text}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            date: { type: Type.STRING, description: "ISO date format YYYY-MM-DD. Critically important to resolve relative terms!" },
            startTime: { type: Type.STRING, description: "HH:mm format" },
            endTime: { type: Type.STRING, description: "HH:mm format" },
            activity: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { 
              type: Type.STRING, 
              enum: ['work', 'personal', 'health', 'leisure', 'other'] 
            }
          },
          required: ["activity", "startTime", "endTime", "category", "date"]
        }
      }
    }
  });

  try {
    const textOutput = response.text || "[]";
    const data = JSON.parse(textOutput);
    return data.map((item: any) => ({
      ...item,
      id: item.id || Math.random().toString(36).substr(2, 9),
      description: item.description || ""
    }));
  } catch (e) {
    console.error("Error parsing Gemini response:", e);
    return [];
  }
}
