import { GoogleGenAI, Modality } from "@google/genai";

// Knowledge base snippets in Tamil (simulating a vector DB retrieve)
const MEDICAL_KNOWLEDGE_BASE = [
  "காய்ச்சல் அதிகமாக இருந்தால் அதிக தண்ணீர் குடிக்கவும் மற்றும் ஓய்வெடுக்கவும்.",
  "வயிற்று வலி இருந்தால் எளிதில் செரிமானம் ஆகும் உணவுகளை மட்டும் உட்கொள்ளவும்.",
  "தலைவலி தொடர்ந்து இருந்தால் போதிய தூக்கம் மற்றும் நீர்ச்சத்து இருப்பதை உறுதி செய்யவும்.",
  "சருமத்தில் அரிப்பு ஏற்பட்டால் அப்பகுதியைச் சுரண்ட வேண்டாம், குளிர்ந்த நீரால் கழுவவும்.",
  "இருமல் இருந்தால் மிதமான வெந்நீரில் உப்பு கலந்து வாய் கொப்பளிக்கவும்.",
  "மூட்டு வலி இருந்தால் கடினமான வேலைகளைத் தவிர்க்கவும்.",
  "நீரிழிவு நோயாளிகள் சர்க்கரை கலந்த உணவுகளைத் தவிர்க்க வேண்டும்.",
  "ரத்த அழுத்தம் உள்ளவர்கள் உப்பின் அளவைக் குறைக்க வேண்டும்."
];

export class MedicalAdvisorService {
  private ai: GoogleGenAI;

  constructor() {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not defined");
    }
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }

  async getAdvice(userVoiceText: string): Promise<string> {
    try {
      // Step: Simulating Vector DB Query
      // We could use gemini-embedding-2-preview here, 
      // but for this implementation we provide the knowledge base to the system prompt
      
      const response = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: userVoiceText,
        config: {
          systemInstruction: `
            You are "Arul", an expert AI Medical Advisor specializing in Tamil medicine and general health.
            Your goal is to provide helpful, concise, and accurate medical advice in Tamil based on the user's input.
            
            Knowledge Base context:
            ${MEDICAL_KNOWLEDGE_BASE.join('\n')}
            
            Guidelines:
            1. Respond ONLY in Tamil.
            2. Be empathetic and professional.
            3. Keep the answer brief (2-3 sentences) suitable for voice response.
            4. If the situation sounds serious, ALWAYS add a disclaimer to consult a real doctor immediately. (e.g., "இது ஒரு அவசர நிலை என்றால் உடனடியாக மருத்துவரை அணுகவும்.")
            5. Do not use complex medical jargon.
          `,
          temperature: 0.7,
        },
      });

      return response.text || "மன்னிக்கவும், என்னால் பதிலளிக்க முடியவில்லை. மீண்டும் முயலவும்.";
    } catch (error) {
      console.error("Gemini Error:", error);
      return "தொழில்நுட்பக் கோளாறு ஏற்பட்டுள்ளது. தயவுசெய்து சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.";
    }
  }

  async generateSpeech(text: string): Promise<string | null> {
    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }, // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
            },
          },
        },
      });

      const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      return audioData || null;
    } catch (error) {
      console.error("Gemini TTS Error:", error);
      return null;
    }
  }
}
