import dotenv from "dotenv";
dotenv.config();

console.log("!!! SERVER PROCESS STARTING !!!");
console.log("NODE_ENV:", process.env.NODE_ENV);

import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import twilio from "twilio";
import { spawnSync } from "child_process";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  console.log("--- Starting startServer function ---");
  try {
    const app = express();
    const PORT = parseInt(process.env.PORT || "3000", 10);

    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    const invitationAudioDir = path.join(process.cwd(), "public", "invitation-audio");
    const invitationDataDir = path.join(process.cwd(), "data");
    const invitationDataFile = path.join(invitationDataDir, "invitation-campaigns.json");
    fs.mkdirSync(invitationAudioDir, { recursive: true });
    fs.mkdirSync(invitationDataDir, { recursive: true });
    app.use("/invitation-audio", express.static(invitationAudioDir));

    // Twilio Client Initialization (Lazy & Safe)
    const getTwilioClient = () => {
      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      const authToken = process.env.TWILIO_AUTH_TOKEN;
      if (!accountSid || !authToken) {
        console.warn("WARNING: Twilio credentials missing in Environment Variables");
        return null;
      }
      try {
        return twilio(accountSid, authToken);
      } catch (e) {
        console.error("Twilio Init Error:", e);
        return null;
      }
    };

    // Health Check for Render deployment
    app.get("/api/health", (req, res) => {
      res.json({ status: "healthy", timestamp: new Date().toISOString(), env: process.env.NODE_ENV });
    });

    // Helper to generate TwiML with smart language and voice detection
    const escapeXml = (value: string) =>
      String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");

    const getVoiceSettings = (language: string, greeting: string, prompt: string, selectedVoice?: string) => {
      // Check if it's Hindi based on language string or presence of Devanagari Hindi characters
      const hasHindiChars = /[\u0900-\u097F]/.test(greeting || '') || /[\u0900-\u097F]/.test(prompt || '');
      const isHindi = hasHindiChars || 
        (language && (language.toLowerCase().includes('hindi') || language.toLowerCase().includes('hi')));

      let voice = "Polly.Joanna";
      let langAttr = "en-US";

      if (isHindi) {
        voice = "Polly.Aditi"; // High quality Indian female voice for Hindi
        langAttr = "hi-IN";
      } else if (language && (language.toLowerCase().includes('india') || language.toLowerCase().includes('in'))) {
        voice = "Polly.Aditi"; // High quality Indian female voice for Indian English
        langAttr = "en-IN";
      }

      const supportedVoices = new Set(["Polly.Aditi", "alice", "Polly.Joanna", "woman", "man"]);
      const normalizedSelectedVoice = selectedVoice === "Polly.Aditi-Neural" ? "Polly.Aditi" : selectedVoice;

      // If they passed a supported custom voice, override.
      if (normalizedSelectedVoice && supportedVoices.has(normalizedSelectedVoice)) {
        voice = normalizedSelectedVoice;
        // Make sure language code is set correctly for selected voice
        if (voice.includes('Aditi')) {
          langAttr = isHindi ? "hi-IN" : "en-IN";
        } else if (voice === 'alice') {
          langAttr = isHindi ? "hi-IN" : "en-US";
        } else if (voice.includes('Joanna')) {
          langAttr = "en-US";
        } else if (voice === 'woman' || voice === 'man') {
          langAttr = "en-US";
        }
      }

      return { voice, langAttr, isHindi };
    };

    const getPublicBaseUrl = (req: express.Request) => {
      const envUrl = process.env.APP_URL || process.env.PUBLIC_URL;
      if (envUrl) {
        return envUrl.replace(/\/$/, "");
      }
      return `${req.protocol}://${req.get("host")}`;
    };

    const requirePublicCallbackUrl = (req: express.Request) => {
      const baseUrl = getPublicBaseUrl(req);
      const hostname = (() => {
        try {
          return new URL(baseUrl).hostname;
        } catch {
          return "";
        }
      })();
      const isLocalUrl = ["localhost", "127.0.0.1", "0.0.0.0", "::1"].includes(hostname);

      if (!process.env.APP_URL && !process.env.PUBLIC_URL) {
        throw new Error("APP_URL is required for live Twilio calls. Set it to your public HTTPS app URL, for example an ngrok or deployed Render URL.");
      }

      if (isLocalUrl) {
        throw new Error("APP_URL cannot be localhost for Twilio calls. Use a public HTTPS URL, for example an ngrok or deployed Render URL.");
      }

      return baseUrl;
    };

    const callSessions = new Map<string, {
      agentName: string;
      prompt: string;
      language: string;
      voice: string;
    }>();

    type InvitationCallStatus = "Pending" | "Running" | "Answered" | "Busy" | "Failed" | "No Answer" | "Completed";
    type InvitationLog = {
      phoneNumber: string;
      status: InvitationCallStatus;
      duration: string;
      dateTime: string;
      callSid?: string;
    };
    type InvitationCampaign = {
      id: string;
      audioUrl: string;
      phoneNumbers: string[];
      status: "idle" | "running" | "paused" | "stopped" | "completed";
      index: number;
      completed: number;
      failed: number;
      running?: string;
      activeCallSid?: string;
      twilioCredentials?: {
        accountSid: string;
        authToken: string;
        phoneNumber: string;
      } | null;
      logs: InvitationLog[];
      createdAt: string;
    };

    const invitationCampaigns = new Map<string, InvitationCampaign>();
    const invitationCallToCampaign = new Map<string, string>();

    const persistInvitationCampaigns = () => {
      fs.writeFileSync(invitationDataFile, JSON.stringify([...invitationCampaigns.values()], null, 2));
    };

    if (fs.existsSync(invitationDataFile)) {
      try {
        const savedCampaigns = JSON.parse(fs.readFileSync(invitationDataFile, "utf8")) as InvitationCampaign[];
        for (const campaign of savedCampaigns) {
          invitationCampaigns.set(campaign.id, {
            ...campaign,
            status: ["running", "paused"].includes(campaign.status) ? "stopped" : campaign.status,
            running: undefined,
            activeCallSid: undefined,
          });
        }
      } catch (error) {
        console.error("Invitation campaign history load error:", error);
      }
    }

    const toInvitationProgress = (campaign: InvitationCampaign) => ({
      campaignId: campaign.id,
      status: campaign.status,
      total: campaign.phoneNumbers.length,
      completed: campaign.completed,
      failed: campaign.failed,
      running: campaign.running,
    });

    const createInvitationTwiml = (audioUrl: string) => `<?xml version="1.0" encoding="UTF-8"?>
      <Response>
        <Play>${escapeXml(audioUrl)}</Play>
        <Hangup />
      </Response>
    `;

    const writePcm16Wav = (samples: Int16Array, sampleRate: number) => {
      const header = Buffer.alloc(44);
      const dataSize = samples.length * 2;
      header.write("RIFF", 0);
      header.writeUInt32LE(36 + dataSize, 4);
      header.write("WAVE", 8);
      header.write("fmt ", 12);
      header.writeUInt32LE(16, 16);
      header.writeUInt16LE(1, 20);
      header.writeUInt16LE(1, 22);
      header.writeUInt32LE(sampleRate, 24);
      header.writeUInt32LE(sampleRate * 2, 28);
      header.writeUInt16LE(2, 32);
      header.writeUInt16LE(16, 34);
      header.write("data", 36);
      header.writeUInt32LE(dataSize, 40);

      const pcm = Buffer.alloc(dataSize);
      for (let index = 0; index < samples.length; index += 1) {
        pcm.writeInt16LE(samples[index], index * 2);
      }

      return Buffer.concat([header, pcm]);
    };

    const normalizeWavForTelephony = (input: Buffer) => {
      if (input.toString("ascii", 0, 4) !== "RIFF" || input.toString("ascii", 8, 12) !== "WAVE") {
        throw new Error("Invalid WAV file.");
      }

      let offset = 12;
      let audioFormat = 0;
      let channels = 0;
      let sampleRate = 0;
      let bitsPerSample = 0;
      let dataOffset = -1;
      let dataSize = 0;

      while (offset + 8 <= input.length) {
        const chunkId = input.toString("ascii", offset, offset + 4);
        const chunkSize = input.readUInt32LE(offset + 4);
        const chunkDataOffset = offset + 8;

        if (chunkId === "fmt ") {
          audioFormat = input.readUInt16LE(chunkDataOffset);
          channels = input.readUInt16LE(chunkDataOffset + 2);
          sampleRate = input.readUInt32LE(chunkDataOffset + 4);
          bitsPerSample = input.readUInt16LE(chunkDataOffset + 14);
        }

        if (chunkId === "data") {
          dataOffset = chunkDataOffset;
          dataSize = chunkSize;
          break;
        }

        offset = chunkDataOffset + chunkSize + (chunkSize % 2);
      }

      if (audioFormat !== 1 || bitsPerSample !== 16 || channels < 1 || dataOffset < 0) {
        throw new Error("Unsupported WAV format. Please use 16-bit PCM WAV or MP3.");
      }

      const frameCount = Math.floor(dataSize / (channels * 2));
      const mono = new Int16Array(frameCount);
      for (let frame = 0; frame < frameCount; frame += 1) {
        let total = 0;
        for (let channel = 0; channel < channels; channel += 1) {
          total += input.readInt16LE(dataOffset + (frame * channels + channel) * 2);
        }
        mono[frame] = Math.round(total / channels);
      }

      if (sampleRate === 8000) {
        return writePcm16Wav(mono, 8000);
      }

      const outputLength = Math.max(1, Math.floor((mono.length * 8000) / sampleRate));
      const resampled = new Int16Array(outputLength);
      for (let index = 0; index < outputLength; index += 1) {
        const sourcePosition = (index * sampleRate) / 8000;
        const leftIndex = Math.floor(sourcePosition);
        const rightIndex = Math.min(leftIndex + 1, mono.length - 1);
        const fraction = sourcePosition - leftIndex;
        resampled[index] = Math.round(mono[leftIndex] * (1 - fraction) + mono[rightIndex] * fraction);
      }

      return writePcm16Wav(resampled, 8000);
    };

    const getInvitationTwilio = (campaign: InvitationCampaign) => {
      let client = null;
      let twilioNumber = process.env.TWILIO_PHONE_NUMBER;

      if (campaign.twilioCredentials?.accountSid && campaign.twilioCredentials?.authToken && campaign.twilioCredentials?.phoneNumber) {
        client = twilio(campaign.twilioCredentials.accountSid, campaign.twilioCredentials.authToken);
        twilioNumber = campaign.twilioCredentials.phoneNumber;
      }

      if (!client) {
        client = getTwilioClient();
      }

      if (!client) {
        throw new Error("Twilio client not initialized. Please configure your Twilio credentials in Settings.");
      }

      return { client, twilioNumber: requireTwilioNumber(twilioNumber) };
    };

    const updateInvitationLog = (campaign: InvitationCampaign, phoneNumber: string, status: InvitationCallStatus, duration = "-", callSid?: string) => {
      const existing = campaign.logs.find((log) => log.phoneNumber === phoneNumber);
      const next = {
        phoneNumber,
        status,
        duration,
        dateTime: new Date().toLocaleString(),
        callSid,
      };
      if (existing) {
        Object.assign(existing, next);
      } else {
        campaign.logs.push(next);
      }
    };

    const startNextInvitationCall = async (campaign: InvitationCampaign, req: express.Request) => {
      if (campaign.status !== "running" || campaign.activeCallSid) return;

      if (campaign.index >= campaign.phoneNumbers.length) {
        campaign.status = "completed";
        campaign.running = undefined;
        persistInvitationCampaigns();
        return;
      }

      const phoneNumber = campaign.phoneNumbers[campaign.index];
      campaign.running = phoneNumber;
      updateInvitationLog(campaign, phoneNumber, "Running");

      try {
        const { client, twilioNumber } = getInvitationTwilio(campaign);
        const baseUrl = requirePublicCallbackUrl(req);
        const statusCallback = `${baseUrl}/api/invitation/twilio/status`;
        const call = await client.calls.create({
          twiml: createInvitationTwiml(campaign.audioUrl),
          to: phoneNumber,
          from: twilioNumber,
          statusCallback,
          statusCallbackEvent: ["completed"],
          statusCallbackMethod: "POST",
        });

        campaign.activeCallSid = call.sid;
        invitationCallToCampaign.set(call.sid, campaign.id);
        updateInvitationLog(campaign, phoneNumber, "Answered", "-", call.sid);
        persistInvitationCampaigns();
      } catch (error: any) {
        campaign.failed += 1;
        campaign.index += 1;
        campaign.running = undefined;
        campaign.activeCallSid = undefined;
        updateInvitationLog(campaign, phoneNumber, "Failed", "-", undefined);
        persistInvitationCampaigns();
        console.error("Invitation call error:", error);
        await startNextInvitationCall(campaign, req);
      }
    };

    const createCallSession = (agentName?: string, prompt?: string, language?: string, voice?: string) => {
      const sessionId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      callSessions.set(sessionId, {
        agentName: agentName || "Trueline Solution AI Receptionist",
        prompt: prompt || "You are the AI representative for 365 CRM.\nCompany Overview:\n- 365 CRM is an easy, effective, all-in-one CRM software to manage leads, automate follow-ups, and track business operations right from mobile (Android/iOS apps). Trusted by 83,000+ businesses. Reduces lead leakage to 0%.\nKey Features:\n- Lead & Follow-up automation.\n- Dashboard for Sales, Marketing, HRMS, Accounting & Services.\n- Integrations: Facebook, Instagram, Google Ads, IndiaMART, Just Dial, MagicBricks, 99acres, WhatsApp.\n- HRMS: Employee Monitoring, Face Attendance, Field Staff Tracking, Payroll.\n- Reminders: Birthdays, Payment Due Dates, Meetings.\nFAQs:\n- What is it? Tool to centralize data, automate workflows, and boost sales.\n- Multi-user? Yes, supports custom roles & permissions.\n- Customization? Yes, department modules (Sales, HR, Finance) & dashboards.\n- Free trial? Yes, free trial & live product demo.\nMain Goal: Ask for caller's Name, Mobile, and Email to schedule a \"Free Trial\" or \"Live Demo\" if they show interest.\nEscalation: If they need human support, provide numbers: +91 9913299890 or +91 9913299865.\n\nCRITICAL RULES:\n1. Speak in a friendly, mixed Hindi & English (Hinglish/Hindi) tone.\n2. DO NOT say greeting words like \"Namaste\", \"Hello\", \"Pranam\", or introduce yourself again in follow-up answers. Only answer the question directly.\n3. Keep answers extremely short (under 20 words, maximum 2 sentences) for fast call responses.\n4. Stick strictly to the company details above. Do not make up facts.",
        language: language || "English + Hindi",
        voice: voice || "Polly.Aditi",
      });
      return sessionId;
    };

    const getSpeechText = (value: string, fallback: string) => {
      const text = String(value || fallback || "").trim();
      return text.length > 700 ? `${text.slice(0, 700)}...` : text;
    };

    const getGatherTwiML = (actionUrl: string, voice: string, langAttr: string, message: string, fallbackMessage: string) => {
      return `<?xml version="1.0" encoding="UTF-8"?>
        <Response>
          <Gather input="speech dtmf" action="${escapeXml(actionUrl)}" method="POST" language="${langAttr}" speechTimeout="auto" timeout="7" numDigits="1">
            <Say voice="${voice}" language="${langAttr}">${escapeXml(message)}</Say>
          </Gather>
          <Say voice="${voice}" language="${langAttr}">${escapeXml(fallbackMessage)}</Say>
          <Redirect method="POST">${escapeXml(actionUrl)}</Redirect>
        </Response>
      `;
    };

    const normalizeE164PhoneNumber = (input: unknown) => {
      const raw = String(input || "").trim();
      const cleaned = raw.replace(/[^0-9+]/g, "");
      const digits = cleaned.replace(/\D/g, "");

      if (!digits || digits.length < 10 || digits.length > 15) {
        throw new Error(`Invalid phone number: ${raw || "empty"}. Use E.164 format, for example +91940934203.`);
      }

      if (cleaned.startsWith("+")) {
        return `+${digits}`;
      }

      if (digits.length === 10) {
        return `+91${digits}`;
      }

      return `+${digits}`;
    };

    const requireTwilioNumber = (value: string | undefined) => {
      if (!value) {
        throw new Error("Twilio phone number is missing. Add it in Settings or set TWILIO_PHONE_NUMBER.");
      }
      return normalizeE164PhoneNumber(value);
    };

    const getTwiML = (req: express.Request, sessionId: string, agentName: string, prompt: string, language: string, greeting: string, selectedVoice?: string): string => {
      const { voice, langAttr, isHindi } = getVoiceSettings(language, greeting, prompt, selectedVoice);
      let message = "";
      if (greeting) {
        message = greeting;
      } else {
        if (isHindi) {
          message = `नमस्ते, मैं 365 CRM का एआई असिस्टेंट हूँ। मैं आज आपकी क्या सहायता कर सकता हूँ?`;
        } else {
          message = `Hello, this is the AI assistant for 365 CRM. How can I help you today?`;
        }
      }
      message = getSpeechText(message, "Hello, how can I help you today?");

      const actionParams = new URLSearchParams({
        sessionId,
      });
      const actionUrl = `${getPublicBaseUrl(req)}/api/twilio/respond?${actionParams.toString()}`;

      return getGatherTwiML(
        actionUrl,
        voice,
        langAttr,
        message,
        isHindi ? "मुझे आपका जवाब सुनाई नहीं दिया। कृपया बोलकर जवाब दें।" : "I did not hear your response. Please speak after the tone."
      );
    };

    const generateCallResponse = async (userInput: string, agentName: string, prompt: string, language: string) => {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE" || apiKey.startsWith("YOUR_")) {
        return language?.toLowerCase().includes("hindi")
          ? "जी, मैं आपकी बात समझ गया। हमारी टीम जल्द ही आपको पूरी जानकारी देगी।"
          : "I understand. Our team will help you with the details shortly.";
      }

      const { GoogleGenAI } = await import("@google/genai");
      const genAI = new GoogleGenAI({ apiKey });

      const modelsToTry = ["gemini-2.5-flash", "gemini-3-flash-preview"];
      
      for (const model of modelsToTry) {
        try {
          console.log(`Attempting response generation with model: ${model}`);
          const response = await genAI.models.generateContent({
            model: model,
            contents: `You are ${agentName || "Trueline Solution AI Receptionist"} on a live phone call.
Language preference: ${language || "English + Hindi"}.
Agent instructions: ${prompt || "You are the AI representative for 365 CRM.\nCompany Overview:\n- 365 CRM is an easy, effective, all-in-one CRM software to manage leads, automate follow-ups, and track business operations right from mobile (Android/iOS apps). Trusted by 83,000+ businesses. Reduces lead leakage to 0%.\nKey Features:\n- Lead & Follow-up automation.\n- Dashboard for Sales, Marketing, HRMS, Accounting & Services.\n- Integrations: Facebook, Instagram, Google Ads, IndiaMART, Just Dial, MagicBricks, 99acres, WhatsApp.\n- HRMS: Employee Monitoring, Face Attendance, Field Staff Tracking, Payroll.\n- Reminders: Birthdays, Payment Due Dates, Meetings.\nFAQs:\n- What is it? Tool to centralize data, automate workflows, and boost sales.\n- Multi-user? Yes, supports custom roles & permissions.\n- Customization? Yes, department modules (Sales, HR, Finance) & dashboards.\n- Free trial? Yes, free trial & live product demo.\nMain Goal: Ask for caller's Name, Mobile, and Email to schedule a \"Free Trial\" or \"Live Demo\" if they show interest.\nEscalation: If they need human support, provide numbers: +91 9913299890 or +91 9913299865.\n\nCRITICAL RULES:\n1. Speak in a friendly, mixed Hindi & English (Hinglish/Hindi) tone.\n2. DO NOT say greeting words like \"Namaste\", \"Hello\", \"Pranam\", or introduce yourself again in follow-up answers. Only answer the question directly.\n3. Keep answers extremely short (under 20 words, maximum 2 sentences) for fast call responses.\n4. Stick strictly to the company details above. Do not make up facts."}
Customer said: ${userInput || "No clear response."}

CRITICAL PHONE RESPONSE GUIDELINES:
1. Speak naturally, politely, and briefly in a mix of Hindi and English (Hinglish/Hindi).
2. DO NOT say greeting words like "Namaste" or "Hello" or introduce yourself again if this is a follow-up answer.
3. Keep responses extremely short, under 20 words (maximum 1 or 2 sentences) so that the call has very low latency and is fast.
4. Stick strictly to the company information provided. Do not make up facts.`
          });
          if (response.text) {
            console.log(`Successfully generated response using model: ${model}`);
            return response.text;
          }
        } catch (error: any) {
          console.warn(`Model ${model} failed:`, error.message || error);
        }
      }

      console.error("All Gemini models failed to generate content.");
      return language?.toLowerCase().includes("hindi")
        ? "जी, मैं आपकी बात समझ गया। हमारे प्रतिनिधि जल्द ही आपसे संपर्क करेंगे।"
        : "Thank you, I understand. Our team will contact you shortly.";
    };

    app.post("/api/twilio/respond", async (req, res) => {
      const { sessionId = "" } = req.query;
      const session = callSessions.get(String(sessionId));
      const speechResult = String(req.body?.SpeechResult || "");
      const digits = String(req.body?.Digits || "");
      const agent = session?.agentName || "Trueline Solution AI Receptionist";
      const instructions = session?.prompt || "You are the AI representative for 365 CRM.\nCompany Overview:\n- 365 CRM is an easy, effective, all-in-one CRM software to manage leads, automate follow-ups, and track business operations right from mobile (Android/iOS apps). Trusted by 83,000+ businesses. Reduces lead leakage to 0%.\nKey Features:\n- Lead & Follow-up automation.\n- Dashboard for Sales, Marketing, HRMS, Accounting & Services.\n- Integrations: Facebook, Instagram, Google Ads, IndiaMART, Just Dial, MagicBricks, 99acres, WhatsApp.\n- HRMS: Employee Monitoring, Face Attendance, Field Staff Tracking, Payroll.\n- Reminders: Birthdays, Payment Due Dates, Meetings.\nFAQs:\n- What is it? Tool to centralize data, automate workflows, and boost sales.\n- Multi-user? Yes, supports custom roles & permissions.\n- Customization? Yes, department modules (Sales, HR, Finance) & dashboards.\n- Free trial? Yes, free trial & live product demo.\nMain Goal: Ask for caller's Name, Mobile, and Email to schedule a \"Free Trial\" or \"Live Demo\" if they show interest.\nEscalation: If they need human support, provide numbers: +91 9913299890 or +91 9913299865.\n\nCRITICAL RULES:\n1. Speak in a friendly, mixed Hindi & English (Hinglish/Hindi) tone.\n2. DO NOT say greeting words like \"Namaste\", \"Hello\", \"Pranam\", or introduce yourself again in follow-up answers. Only answer the question directly.\n3. Keep answers extremely short (under 20 words, maximum 2 sentences) for fast call responses.\n4. Stick strictly to the company details above. Do not make up facts.";
      const lang = session?.language || "English + Hindi";
      const selectedVoice = session?.voice || "Polly.Aditi";
      const { voice: twilioVoice, langAttr, isHindi } = getVoiceSettings(lang, "", instructions, selectedVoice);
      const actionParams = new URLSearchParams({
        sessionId: String(sessionId),
      });
      const actionUrl = `${getPublicBaseUrl(req)}/api/twilio/respond?${actionParams.toString()}`;
      const userInput = speechResult || (digits ? `Customer pressed ${digits} on the keypad.` : "");
      const noInputReply = isHindi
        ? "मैं सुन रहा हूँ। कृपया बोलकर बताइए, मैं आपकी मदद करूँगा।"
        : "I am listening. Please tell me how I can help you.";
      const aiReply = userInput
        ? getSpeechText(await generateCallResponse(userInput, agent, instructions, lang), "Thank you. Please tell me how I can help you.")
        : noInputReply;

      res.type("text/xml").send(getGatherTwiML(
        actionUrl,
        twilioVoice,
        langAttr,
        aiReply,
        isHindi ? "मुझे जवाब नहीं मिला। कृपया बोलकर बताइए।" : "I did not get a response. Please speak after the tone."
      ));
    });

    // API Route to save Gemini API key
    app.post("/api/save-gemini-key", async (req, res) => {
      const { apiKey } = req.body;
      if (!apiKey) {
        return res.status(400).json({ error: "API Key is required" });
      }
      try {
        process.env.GEMINI_API_KEY = apiKey;
        
        const fs = await import("fs");
        const envPath = path.join(process.cwd(), ".env");
        let envContent = "";
        if (fs.existsSync(envPath)) {
          envContent = fs.readFileSync(envPath, "utf8");
        }
        
        if (envContent.match(/^GEMINI_API_KEY=.*/m)) {
          envContent = envContent.replace(/^GEMINI_API_KEY=.*/m, `GEMINI_API_KEY="${apiKey}"`);
        } else {
          envContent = `GEMINI_API_KEY="${apiKey}"\n` + envContent;
        }
        fs.writeFileSync(envPath, envContent, "utf8");
        
        res.json({ success: true, message: "Gemini API key saved successfully." });
      } catch (error: any) {
        console.error("Failed to save Gemini key:", error);
        res.status(500).json({ error: error.message || "Failed to save API key" });
      }
    });

    // API Route to initiate a call
    app.post("/api/make-call", async (req, res) => {
      const { phoneNumber, to, agentName, prompt, language, greeting, voice, twilioCredentials } = req.body;
      const rawTargetNumber = phoneNumber || to;

      if (!rawTargetNumber) {
        return res.status(400).json({ error: "Phone number is required" });
      }

      try {
        const targetNumber = normalizeE164PhoneNumber(rawTargetNumber);
        let client = null;
        let twilioNumber = process.env.TWILIO_PHONE_NUMBER;

        if (twilioCredentials && twilioCredentials.accountSid && twilioCredentials.authToken && twilioCredentials.phoneNumber) {
          try {
            client = twilio(twilioCredentials.accountSid, twilioCredentials.authToken);
            twilioNumber = twilioCredentials.phoneNumber;
          } catch (e: any) {
            console.error("Custom Twilio Init Error:", e);
          }
        }

        if (!client) {
          client = getTwilioClient();
        }

        if (!client) {
          throw new Error("Twilio client not initialized. Please configure your Twilio Account SID, Auth Token, and Phone Number in Settings or Env variables.");
        }

        twilioNumber = requireTwilioNumber(twilioNumber);
        requirePublicCallbackUrl(req);

        // Create a TwiML response
        const sessionId = createCallSession(agentName, prompt, language, voice);
        const twiml = getTwiML(req, sessionId, agentName, prompt, language, greeting, voice);

        const call = await client.calls.create({
          twiml: twiml,
          to: targetNumber,
          from: twilioNumber!,
        });

        res.json({ success: true, callSid: call.sid });
      } catch (error: any) {
        console.error("Twilio Error:", error);
        res.status(500).json({ error: error.message || "Failed to initiate call" });
      }
    });

    // API Route for bulk calls
    app.post("/api/bulk-call", async (req, res) => {
      const { phoneNumbers, agentName, prompt, language, greeting, voice, twilioCredentials } = req.body;

      if (!phoneNumbers || !Array.isArray(phoneNumbers)) {
        return res.status(400).json({ error: "Phone numbers array is required" });
      }

      try {
        let client = null;
        let twilioNumber = process.env.TWILIO_PHONE_NUMBER;

        if (twilioCredentials && twilioCredentials.accountSid && twilioCredentials.authToken && twilioCredentials.phoneNumber) {
          try {
            client = twilio(twilioCredentials.accountSid, twilioCredentials.authToken);
            twilioNumber = twilioCredentials.phoneNumber;
          } catch (e: any) {
            console.error("Custom Twilio Init Error:", e);
          }
        }

        if (!client) {
          client = getTwilioClient();
        }

        if (!client) {
          throw new Error("Twilio client not initialized. Please configure your Twilio credentials in Settings.");
        }

        twilioNumber = requireTwilioNumber(twilioNumber);
        requirePublicCallbackUrl(req);

        const sessionId = createCallSession(agentName, prompt, language, voice);
        const twiml = getTwiML(req, sessionId, agentName, prompt, language, greeting, voice);

        const results = [];
        // In a real production app, you would use a queue system (like BullMQ) 
        // to handle thousands of calls without blocking the server.
        for (const phoneNumber of phoneNumbers) {
          try {
            const targetNumber = normalizeE164PhoneNumber(phoneNumber);
            const call = await client.calls.create({
              twiml: twiml,
              to: targetNumber,
              from: twilioNumber!,
            });
            results.push({ phoneNumber: targetNumber, success: true, callSid: call.sid });
          } catch (err: any) {
            results.push({ phoneNumber, success: false, error: err.message });
          }
        }

        res.json({ success: true, results });
      } catch (error: any) {
        console.error("Bulk Call Error:", error);
        res.status(500).json({ error: error.message || "Failed to initiate bulk calls" });
      }
    });

    app.post(
      "/api/invitation/audio",
      express.raw({ type: ["audio/mpeg", "audio/wav", "audio/wave", "audio/x-wav", "application/octet-stream"], limit: "50mb" }),
      (req, res) => {
        try {
          const originalName = String(req.query.filename || "invitation-audio.mp3");
          const extension = path.extname(originalName).toLowerCase();
          if (![".mp3", ".wav"].includes(extension)) {
            return res.status(400).json({ error: "Only MP3 and WAV audio files are supported." });
          }

          if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
            return res.status(400).json({ error: "Audio file is required." });
          }

          const safeExtension = extension === ".wav" ? ".wav" : ".mp3";
          const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExtension}`;
          const audioBuffer = extension === ".wav" ? normalizeWavForTelephony(req.body) : req.body;
          fs.writeFileSync(path.join(invitationAudioDir, safeName), audioBuffer);
          const audioUrl = `${getPublicBaseUrl(req)}/invitation-audio/${safeName}`;
          res.json({ success: true, audioUrl, fileName: safeName, normalized: extension === ".wav" });
        } catch (error: any) {
          console.error("Invitation audio upload error:", error);
          res.status(500).json({ error: error.message || "Failed to upload invitation audio." });
        }
      }
    );

    app.post("/api/invitation/campaigns", async (req, res) => {
      const { audioUrl, phoneNumbers, twilioCredentials } = req.body;

      if (!audioUrl || typeof audioUrl !== "string") {
        return res.status(400).json({ error: "Uploaded audio URL is required." });
      }

      if (!Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
        return res.status(400).json({ error: "phoneNumbers array is required." });
      }

      try {
        requirePublicCallbackUrl(req);
        const seen = new Set<string>();
        const numbers = phoneNumbers
          .map(normalizeE164PhoneNumber)
          .filter((phoneNumber: string) => {
            if (seen.has(phoneNumber)) return false;
            seen.add(phoneNumber);
            return true;
          });

        const campaign: InvitationCampaign = {
          id: `inv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          audioUrl,
          phoneNumbers: numbers,
          status: "running",
          index: 0,
          completed: 0,
          failed: 0,
          twilioCredentials: twilioCredentials || null,
          logs: numbers.map((phoneNumber: string) => ({
            phoneNumber,
            status: "Pending",
            duration: "-",
            dateTime: new Date().toLocaleString(),
          })),
          createdAt: new Date().toISOString(),
        };

        invitationCampaigns.set(campaign.id, campaign);
        persistInvitationCampaigns();
        await startNextInvitationCall(campaign, req);
        res.json({ success: true, progress: toInvitationProgress(campaign), logs: campaign.logs });
      } catch (error: any) {
        console.error("Invitation campaign start error:", error);
        res.status(500).json({ error: error.message || "Failed to start invitation campaign." });
      }
    });

    app.get("/api/invitation/campaigns/:campaignId", (req, res) => {
      const campaign = invitationCampaigns.get(req.params.campaignId);
      if (!campaign) {
        return res.status(404).json({ error: "Invitation campaign not found." });
      }
      res.json({ success: true, progress: toInvitationProgress(campaign), logs: campaign.logs });
    });

    app.post("/api/invitation/campaigns/:campaignId/pause", (req, res) => {
      const campaign = invitationCampaigns.get(req.params.campaignId);
      if (!campaign) return res.status(404).json({ error: "Invitation campaign not found." });
      if (campaign.status === "running") campaign.status = "paused";
      persistInvitationCampaigns();
      res.json({ success: true, progress: toInvitationProgress(campaign), logs: campaign.logs });
    });

    app.post("/api/invitation/campaigns/:campaignId/resume", async (req, res) => {
      const campaign = invitationCampaigns.get(req.params.campaignId);
      if (!campaign) return res.status(404).json({ error: "Invitation campaign not found." });
      if (campaign.status === "paused") {
        campaign.status = "running";
        persistInvitationCampaigns();
        await startNextInvitationCall(campaign, req);
      }
      res.json({ success: true, progress: toInvitationProgress(campaign), logs: campaign.logs });
    });

    app.post("/api/invitation/campaigns/:campaignId/stop", (req, res) => {
      const campaign = invitationCampaigns.get(req.params.campaignId);
      if (!campaign) return res.status(404).json({ error: "Invitation campaign not found." });
      campaign.status = "stopped";
      campaign.running = undefined;
      persistInvitationCampaigns();
      res.json({ success: true, progress: toInvitationProgress(campaign), logs: campaign.logs });
    });

    app.post("/api/invitation/twilio/status", async (req, res) => {
      const callSid = String(req.body.CallSid || "");
      const campaignId = invitationCallToCampaign.get(callSid);
      const campaign = campaignId ? invitationCampaigns.get(campaignId) : undefined;

      if (!campaign) {
        return res.json({ success: true });
      }

      const phoneNumber = campaign.running || campaign.logs.find((log) => log.callSid === callSid)?.phoneNumber || "";
      const callStatus = String(req.body.CallStatus || "").toLowerCase();
      const duration = req.body.CallDuration ? `${req.body.CallDuration}s` : "-";
      const failedStatuses = new Set(["busy", "failed", "no-answer", "canceled"]);

      if (failedStatuses.has(callStatus)) {
        campaign.failed += 1;
        updateInvitationLog(campaign, phoneNumber, callStatus === "busy" ? "Busy" : callStatus === "no-answer" ? "No Answer" : "Failed", duration, callSid);
      } else {
        campaign.completed += 1;
        updateInvitationLog(campaign, phoneNumber, "Completed", duration, callSid);
      }

      invitationCallToCampaign.delete(callSid);
      campaign.activeCallSid = undefined;
      campaign.running = undefined;
      campaign.index += 1;
      persistInvitationCampaigns();
      await startNextInvitationCall(campaign, req);
      res.json({ success: true });
    });

    const normalizePhoneNumber = (input: unknown) => {
      return normalizeE164PhoneNumber(input);
    };

    const runAdbCommand = (args: string[]) => {
      const result = spawnSync("adb", args, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });

      if (result.error) {
        throw result.error;
      }

      return result;
    };

    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    const buildCoreConfiguration = (agentName?: string, prompt?: string, language?: string, greeting?: string, voice?: string) => ({
      agentName: agentName || "Trueline Solution AI Agent",
      prompt: prompt || "",
      language: language || "",
      greeting: greeting || "",
      voice: voice || "",
      transport: "android-usb",
    });

    const handleAndroidBulkCall = async (req: express.Request, res: express.Response) => {
      const { phoneNumbers, delaySeconds = 5, agentName, prompt, language, greeting, voice } = req.body;

      if (!phoneNumbers || !Array.isArray(phoneNumbers)) {
        return res.status(400).json({ error: "phoneNumbers array is required" });
      }

      try {
        const numbers = phoneNumbers.map(normalizePhoneNumber);
        const safeDelay = Math.min(Math.max(Number(delaySeconds) || 0, 0), 120);

        const devicesResult = runAdbCommand(["devices"]);
        if (devicesResult.status !== 0) {
          throw new Error(devicesResult.stderr || "ADB is not available or not configured correctly.");
        }

        const devices = devicesResult.stdout
          .split(/\r?\n/)
          .slice(1)
          .map((line) => line.trim().split(/\s+/))
          .filter(([serial, status]) => serial && status === "device")
          .map(([serial]) => serial);

        if (!devices.length) {
          throw new Error("No Android device detected. Connect the phone with USB debugging enabled.");
        }

        const deviceSerial = devices[0];
        const coreConfiguration = buildCoreConfiguration(agentName, prompt, language, greeting, voice);

        const results = [];
        for (const phoneNumber of numbers) {
          try {
            const sArgs = deviceSerial
              ? ["-s", deviceSerial, "shell", "am", "start", "-a", "android.intent.action.CALL", "-d", `tel:${phoneNumber}`]
              : ["shell", "am", "start", "-a", "android.intent.action.CALL", "-d", `tel:${phoneNumber}`];
            const dialResult = runAdbCommand(sArgs);

            if (dialResult.status !== 0) {
              throw new Error(dialResult.stderr || `Failed to dial ${phoneNumber}`);
            }

            results.push({ phoneNumber, success: true, coreConfiguration });
            if (safeDelay > 0 && phoneNumber !== numbers[numbers.length - 1]) {
              await wait(safeDelay * 1000);
            }
          } catch (err: any) {
            results.push({ phoneNumber, success: false, error: err.message });
          }
        }

        res.json({ success: true, device: deviceSerial, coreConfiguration, results });
      } catch (error: any) {
        console.error("Android Bulk Call Error:", error);
        const statusCode = error.message?.startsWith("Invalid phone number") ? 400 : 500;
        res.status(statusCode).json({ error: error.message || "Failed to start Android bulk calls" });
      }
    };

    const androidRouteMiddleware = (req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (req.method !== "POST") {
        return next();
      }
      return handleAndroidBulkCall(req, res);
    };

    // API Route for local Android USB calling via ADB
    app.use("/api/android-call", androidRouteMiddleware);
    app.use("/api/android-bulk-call", androidRouteMiddleware);
    app.post("/api/android-call", handleAndroidBulkCall);
    app.post("/api/android-bulk-call", handleAndroidBulkCall);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log("!!! LOADING VITE FOR DEVELOPMENT !!!");
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("--- STARTING IN PRODUCTION MODE ---");
    const distPath = path.join(process.cwd(), "dist");
    if (!path.isAbsolute(distPath)) {
      console.log("Path is not absolute, using fallback...");
    }
    app.use(express.static(distPath));
    // Fixed Express 5 wildcard syntax using regex
    app.get(/^\/(.*)/, (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // --- FORCE SYNC ID: 998877 ---
  const HOST = "0.0.0.0";

  app.listen(PORT, HOST, () => {
    console.log(`--- SERVER IS LIVE ---`);
    console.log(`--- Listening on ${HOST}:${PORT} ---`);
    console.log(`--- Production Mode: ${process.env.NODE_ENV === "production"} ---`);
  });
} catch (error) {
  console.error("!!! CRITICAL STARTUP ERROR !!!");
  console.error(error);
  process.exit(1);
}
}

startServer();
