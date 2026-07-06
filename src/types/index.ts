export interface User {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  createdAt: string;
  role: 'user' | 'admin';
}

export interface Agent {
  id: string;
  userId: string;
  name: string;
  personality: string;
  prompt: string;
  voice: string;
  language: string;
  greeting?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CallLog {
  id: string;
  agentId: string;
  userId: string;
  startTime: string;
  endTime?: string;
  duration?: number;
  status: 'completed' | 'failed' | 'missed' | 'ongoing';
  transcription: string;
  recordingUrl?: string;
  direction: 'inbound' | 'outbound';
}

export interface KnowledgeBase {
  id: string;
  agentId: string;
  title: string;
  content: string;
  type: 'text' | 'pdf';
  createdAt: string;
}

export interface Campaign {
  id: string;
  userId: string;
  agentId: string;
  name: string;
  status: 'draft' | 'running' | 'completed' | 'paused';
  totalNumbers: number;
  completedCalls: number;
  failedCalls: number;
  createdAt: string;
}

export interface CampaignCall {
  id: string;
  campaignId: string;
  phoneNumber: string;
  status: 'pending' | 'calling' | 'completed' | 'failed';
  callSid?: string;
  error?: string;
  startTime?: string;
}
