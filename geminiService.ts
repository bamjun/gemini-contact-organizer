
import { GoogleGenAI, Type } from "@google/genai";
import { ExtractedContact } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

const CONTACT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: 'The full name of the contact' },
    email: { type: Type.STRING, description: 'The email address' },
    phone: { type: Type.STRING, description: 'The phone number' },
    company: { type: Type.STRING, description: 'The company name' },
    position: { type: Type.STRING, description: 'The job title or position' },
    address: { type: Type.STRING, description: 'The company or mailing address' },
  },
  required: ['name'],
};

export const extractContactFromInput = async (
  input: string | { data: string; mimeType: string }
): Promise<ExtractedContact | null> => {
  try {
    const isImage = typeof input !== 'string';
    
    const contents = isImage 
      ? { parts: [{ inlineData: input }, { text: "Extract all available contact information from this image into a structured format." }] }
      : `Extract contact information from the following text (it might be a signature, a simple sentence, or a raw list). Return only the JSON: \n\n${input}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: CONTACT_SCHEMA,
        systemInstruction: "You are a specialized contact detail extractor. Your goal is to identify and extract Name, Email, Phone, Company, Position, and Address from any given input (text or image). If a field is missing, leave it as an empty string. Focus on high precision for professional contexts.",
      },
    });

    const jsonStr = response.text.trim();
    return JSON.parse(jsonStr) as ExtractedContact;
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    return null;
  }
};
