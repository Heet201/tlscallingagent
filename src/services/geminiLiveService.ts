import { GoogleGenAI, Modality } from "@google/genai";

export class GeminiLiveService {
  private ai: any;
  private audioContext: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private isRunning: boolean = false;

  constructor() {
    const apiKey = localStorage.getItem('gemini_api_key') || process.env.MY_API_KEY || process.env.GEMINI_API_KEY;
    this.ai = new GoogleGenAI({ apiKey });
  }

  async startConversation(systemInstruction: string, onTranscription: (text: string, isUser: boolean) => void) {
    if (this.isRunning) return;
    
    try {
      this.isRunning = true;
      
      // Request microphone access
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (micError) {
        console.warn("Microphone access denied or not available, continuing with text-only simulation.");
      }
      
      // Initialize AudioContext for playback
      try {
        this.audioContext = new AudioContext({ sampleRate: 24000 });
      } catch (audioError) {
        console.warn("AudioContext could not be initialized.");
      }
      
      // This is a simplified loop for the "Test Voice" feature
      const simulateInteraction = async (userInput: string) => {
        if (!this.isRunning) return;
        
        onTranscription(userInput, true);
        
        try {
          // Show "Thinking..." state
          onTranscription("...", false);
          
          const response = await this.ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: userInput,
            config: {
              systemInstruction: systemInstruction + " Keep your responses very short and conversational. You are talking over voice."
            }
          });

          const responseText = response.text;

          if (responseText) {
            // Replace "..." with actual response
            onTranscription(responseText, false);
            // Use browser TTS for voice testing as it's most reliable for demo
            this.speak(responseText);
          }
        } catch (err: any) {
          console.error("Gemini API Error:", err);
          onTranscription(`Error: ${err.message || "Failed to get AI response"}`, false);
          throw err;
        }
      };

      // Initial greeting - don't await it so the UI can show "isTesting" state immediately
      simulateInteraction("Hello! Introduce yourself briefly.");

      return true;
    } catch (error) {
      this.isRunning = false;
      console.error("Failed to start conversation:", error);
      throw error;
    }
  }

  private speak(text: string) {
    if (!window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(text);
    // You can customize the voice here if needed
    window.speechSynthesis.speak(utterance);
  }

  async stopConversation() {
    this.isRunning = false;
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.audioContext) {
      await this.audioContext.close();
      this.audioContext = null;
    }
  }

  async playAudio(base64Data: string) {
    if (!this.audioContext || !this.isRunning) return;
    
    try {
      const binaryString = atob(base64Data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      const audioBuffer = await this.audioContext.decodeAudioData(bytes.buffer);
      const source = this.audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.audioContext.destination);
      source.start();
    } catch (e) {
      console.error("Audio playback failed", e);
    }
  }
}

export const geminiLive = new GeminiLiveService();
