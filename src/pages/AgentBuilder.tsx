import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { doc, getDoc, setDoc, updateDoc, collection, addDoc } from '../lib/db';
import { db, auth } from '../lib/firebase';
import DashboardLayout from '../components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  Mic, 
  Save, 
  Trash2, 
  Play, 
  Square, 
  MessageSquare, 
  BookOpen, 
  Settings as SettingsIcon, 
  Phone,
  Smartphone,
  Upload,
  Zap,
  Loader2,
  FileText,
  Badge,
  XCircle,
  ArrowRight
} from 'lucide-react';
import { toast } from 'sonner';
import { Agent } from '../types';
import Papa from 'papaparse';
import { motion } from 'motion/react';

export default function AgentBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isCalling, setIsCalling] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [testPhoneNumber, setTestPhoneNumber] = useState('');
  const [bulkNumbers, setBulkNumbers] = useState('');
  const [isCampaignRunning, setIsCampaignRunning] = useState(false);
  const [campaignProgress, setCampaignProgress] = useState({ total: 0, completed: 0, failed: 0 });
  const [androidNumbers, setAndroidNumbers] = useState('');
  const [androidDelay, setAndroidDelay] = useState(8);
  const [isAndroidCalling, setIsAndroidCalling] = useState(false);
  const [androidProgress, setAndroidProgress] = useState({ total: 0, completed: 0, failed: 0 });
  const [androidDevice, setAndroidDevice] = useState('');
  const [activeTemplate, setActiveTemplate] = useState<string | null>(null);
  const [transcriptions, setTranscriptions] = useState<{text: string, isUser: boolean, timestamp: string}[]>([]);
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const normalizePhoneNumber = (value: string) => {
    const cleaned = value.trim().replace(/[^0-9+]/g, '');
    const digits = cleaned.replace(/\D/g, '');

    if (!digits || digits.length < 10 || digits.length > 15) {
      return '';
    }

    if (cleaned.startsWith('+')) {
      return `+${digits}`;
    }

    if (digits.length === 10) {
      return `+91${digits}`;
    }

    return `+${digits}`;
  };

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcriptions, isTyping]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = async (event: any) => {
        const last = event.results.length - 1;
        const text = event.results[last][0].transcript;
        
        if (text.trim() && isTesting) {
          const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          setTranscriptions(prev => [...prev, { text, isUser: true, timestamp }]);
          
          // Generate AI response
          try {
            setIsTyping(true);
            const aiResponse = await generateAIResponse(text);
            setIsTyping(false);
            setTranscriptions(prev => [...prev, { text: aiResponse, isUser: false, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
            speakText(aiResponse);
          } catch (error) {
            console.error('AI Response Error:', error);
            setIsTyping(false);
          }
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech Recognition Error:', event.error);
        if (event.error === 'not-allowed') {
          toast.error('Microphone access denied. Please allow microphone permissions.');
          setIsTesting(false);
        }
      };

      recognitionRef.current.onend = () => {
        if (isTesting) {
          try {
            recognitionRef.current.start();
          } catch (e) {
            // Might already be started
          }
        }
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      window.speechSynthesis.cancel();
    };
  }, [isTesting]);

  const generateAIResponse = async (userInput: string) => {
    const systemPrompt = `You are an AI voice agent. 
    Personality: ${agent.personality}
    Agent Instructions: ${agent.prompt}
    
    The user is talking to you directly. Give a natural, conversational response that is short and concise (under 30 words).
    User said: ${userInput}`;

    try {
      const { GoogleGenAI } = await import("@google/genai");
      const genAI = new GoogleGenAI({ apiKey: localStorage.getItem('gemini_api_key') || process.env.GEMINI_API_KEY });
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: systemPrompt
      });
      return response.text || "I'm sorry, I couldn't process that.";
    } catch (e) {
      console.error("Gemini Error:", e);
      return `Hello! I am your agent. I heard: "${userInput}". (AI response simulation active)`;
    }
  };

  const speakText = (text: string) => {
    window.speechSynthesis.cancel(); // Stop current speech
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.includes('en') && (v.name.includes('Google') || v.name.includes('Premium'))) || voices[0];
    if (voice) utterance.voice = voice;
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const templates = [
    {
      id: 'sales',
      name: 'Sales Outreach',
      personality: 'Energetic, persuasive, and professional',
      prompt: 'Your goal is to pitch our new AI software to business owners. Start by introducing yourself as Sarah. Ask if they have 2 minutes to talk about automating their customer support. If they say yes, explain that our software can handle 1000 calls at once. Try to book a demo for next Tuesday.'
    },
    {
      id: 'support',
      name: 'Customer Support',
      personality: 'Calm, empathetic, and patient',
      prompt: 'You are a support agent. Your goal is to help customers with their technical issues. Always start by asking for their order ID. Be very polite and use phrases like "I understand your frustration" and "Let me help you with that".'
    },
    {
      id: 'realestate',
      name: 'Real Estate Lead',
      personality: 'Knowledgeable and trustworthy',
      prompt: 'You are a real estate assistant. You are calling people who showed interest in a property. Ask them what their budget is and if they are looking for a 2BHK or 3BHK. Try to schedule a site visit for this weekend.'
    }
  ];

  const applyTemplate = (templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setAgent({
        ...agent,
        name: template.name,
        personality: template.personality,
        prompt: template.prompt
      });
      setActiveTemplate(templateId);
      toast.success(`${template.name} template applied!`);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      complete: (results) => {
        const numbers = results.data
          .flat()
          .map((n: any) => String(n).trim())
          .filter((n: string) => n.length >= 10);
        
        if (numbers.length > 0) {
          setBulkNumbers(numbers.join('\n'));
          toast.success(`Loaded ${numbers.length} numbers from file.`);
        } else {
          toast.error('No valid phone numbers found in file.');
        }
      },
      error: (error) => {
        toast.error('Error parsing file: ' + error.message);
      }
    });
  };

  const [agent, setAgent] = useState<Partial<Agent>>({
    name: '',
    personality: '',
    prompt: '',
    language: '',
    voice: '',
    greeting: ''
  });

  useEffect(() => {
    if (id && id !== 'new') {
      const fetchAgent = async () => {
        const docRef = doc(db, 'agents', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setAgent({ id: docSnap.id, ...docSnap.data() } as Agent);
        } else {
          toast.error('Failed to fetch agent details');
        }
      };
      fetchAgent();
    } else if (location.state?.template) {
      const t = location.state.template;
      setAgent({
        name: t.name || '',
        personality: t.personality || '',
        prompt: t.prompt || '',
        language: t.language || 'English',
        voice: t.voice || 'Standard HD',
        greeting: t.greeting || '',
      });
    }
  }, [id, location.state]);

  const handleSave = async () => {
    const user = auth.currentUser || (localStorage.getItem('demo_user') ? JSON.parse(localStorage.getItem('demo_user')!) : null);
    if (!user) return;
    setLoading(true);
    try {
      const agentData = {
        name: agent.name,
        personality: agent.personality,
        prompt: agent.prompt,
        language: agent.language,
        voice: agent.voice,
        greeting: agent.greeting || '',
        userId: user.uid,
        updatedAt: new Date().toISOString()
      };

      if (id && id !== 'new') {
        await updateDoc(doc(db, 'agents', id), agentData);
        toast.success('Agent updated successfully');
      } else {
        const docRef = await addDoc(collection(db, 'agents'), {
          ...agentData,
          createdAt: new Date().toISOString()
        });
        navigate(`/agents/${docRef.id}`);
        toast.success('Agent created successfully');
      }
    } catch (error: any) {
      console.error('Error saving agent:', error);
      toast.error('Failed to save agent: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartCampaign = async () => {
    const user = auth.currentUser || (localStorage.getItem('demo_user') ? JSON.parse(localStorage.getItem('demo_user')!) : null);
    const numbers = bulkNumbers.split(/[\n,]+/).map(n => n.trim()).filter(n => n.length >= 10);
    if (numbers.length === 0) {
      toast.error('Please enter at least one valid phone number');
      return;
    }

    setIsCampaignRunning(true);
    setCampaignProgress({ total: numbers.length, completed: 0, failed: 0 });
    
    try {
      let campaignId = '';
      if (user) {
        const docRef = await addDoc(collection(db, 'campaigns'), {
          userId: user.uid,
          agentId: id || null,
          name: `${agent.name} Campaign - ${new Date().toLocaleDateString()}`,
          status: 'running',
          totalNumbers: numbers.length,
          completedCalls: 0,
          failedCalls: 0,
          createdAt: new Date().toISOString()
        });
        campaignId = docRef.id;
      }

      const savedConfig = localStorage.getItem('twilio_config');
      let twilioCredentials = null;
      if (savedConfig) {
        try {
          twilioCredentials = JSON.parse(savedConfig);
        } catch (e) {
          console.error(e);
        }
      }

      const response = await fetch('/api/bulk-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumbers: numbers,
          agentName: agent.name,
          prompt: agent.prompt,
          language: agent.language,
          greeting: agent.greeting,
          voice: agent.voice,
          twilioCredentials
        })
      });

      const data = await response.json();
      if (data.success) {
        const completed = data.results.filter((r: any) => r.success).length;
        const failed = data.results.filter((r: any) => !r.success).length;
        setCampaignProgress({ total: numbers.length, completed, failed });
        
        if (campaignId) {
          await updateDoc(doc(db, 'campaigns', campaignId), {
            status: 'completed',
            completedCalls: completed,
            failedCalls: failed
          });
        }
        
        toast.success(`Campaign finished! ${completed} calls initiated, ${failed} failed.`);
      } else {
        throw new Error(data.error || 'Failed to start campaign');
      }
    } catch (error: any) {
      toast.error('Campaign error: ' + error.message);
    } finally {
      setIsCampaignRunning(false);
    }
  };

  const handleStartAndroidAutomation = async () => {
    const numbers = androidNumbers.split(/[\n,]+/).map(n => n.trim()).filter(n => n.length >= 10);
    if (numbers.length === 0) {
      toast.error('Please enter at least one valid phone number');
      return;
    }

    setIsAndroidCalling(true);
    setAndroidDevice('');
    setAndroidProgress({ total: numbers.length, completed: 0, failed: 0 });

    try {
      const response = await fetch('/api/android-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumbers: numbers,
          delaySeconds: androidDelay,
          agentName: agent.name,
          prompt: agent.prompt,
          language: agent.language,
          greeting: agent.greeting,
          voice: agent.voice
        })
      });

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to start Android automation');
      }

      const completed = data.results.filter((r: any) => r.success).length;
      const failed = data.results.filter((r: any) => !r.success).length;
      setAndroidDevice(data.device || '');
      setAndroidProgress({ total: numbers.length, completed, failed });
      toast.success(`Android USB automation finished! ${completed} calls issued, ${failed} failed. Core configuration connected.`);
    } catch (error: any) {
      toast.error('Android automation error: ' + error.message);
    } finally {
      setIsAndroidCalling(false);
    }
  };

  const handleCallTest = async () => {
    const normalizedTestNumber = normalizePhoneNumber(testPhoneNumber);
    if (!normalizedTestNumber) {
      toast.error('Please enter a phone number to test');
      return;
    }
    setIsCalling(true);
    try {
      const savedConfig = localStorage.getItem('twilio_config');
      let twilioCredentials = null;
      if (savedConfig) {
        try {
          twilioCredentials = JSON.parse(savedConfig);
        } catch (e) {
          console.error(e);
        }
      }

      const response = await fetch('/api/make-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: normalizedTestNumber,
          agentName: agent.name,
          prompt: agent.prompt,
          language: agent.language,
          greeting: agent.greeting,
          voice: agent.voice,
          twilioCredentials
        })
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Call initiated! Check your phone.');
        setShowChat(true); // Show chat to monitor/continue
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      toast.error('Failed to initiate call: ' + error.message);
    } finally {
      setIsCalling(false);
    }
  };

  const toggleTest = () => {
    if (!recognitionRef.current) {
      toast.error('Speech recognition not supported in this browser.');
      return;
    }

    if (isTesting) {
      recognitionRef.current.stop();
      window.speechSynthesis.cancel();
      setIsTesting(false);
      setShowChat(true); // Switch to chat mode after voice test
      toast.info('Voice testing stopped. Continuing in chat mode.');
    } else {
      setTranscriptions([]);
      setIsTesting(true);
      setShowChat(false);
      try {
        recognitionRef.current.start();
        toast.info('Voice testing mode active. Speak into your mic.');
      } catch (e) {
        console.error('Start error:', e);
      }
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || isTyping) return;

    const userMsg = chatInput;
    setChatInput('');
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setTranscriptions(prev => [...prev, { text: userMsg, isUser: true, timestamp }]);
    
    setIsTyping(true);
    try {
      const response = await generateAIResponse(userMsg);
      setTranscriptions(prev => [...prev, { text: response, isUser: false, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    } catch (e) {
      console.error('Chat error:', e);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 md:space-y-10">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">{id && id !== 'new' ? 'Edit Agent' : 'Create Agent'}</h1>
            <p className="text-muted-foreground mt-1 font-medium">Configure your AI agent's personality and knowledge.</p>
          </motion.div>
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button 
                variant={isTesting ? "destructive" : "outline"} 
                className="flex-1 sm:flex-none gap-2 border-border text-foreground hover:bg-secondary/40 rounded-xl h-11 px-4 font-bold active:scale-95 transition-all"
                onClick={toggleTest}
              >
                {isTesting ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span className="sm:inline">{isTesting ? 'Stop' : 'Voice'}</span>
              </Button>
              <Button 
                variant={showChat && !isTesting ? "default" : "outline"} 
                className={`flex-1 sm:flex-none gap-2 border-border rounded-xl h-11 px-4 font-bold active:scale-95 transition-all ${showChat && !isTesting ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-foreground hover:bg-secondary/40'}`}
                onClick={() => {
                  if (isTesting) {
                    recognitionRef.current.stop();
                    window.speechSynthesis.cancel();
                    setIsTesting(false);
                  }
                  setShowChat(!showChat);
                }}
              >
                <MessageSquare className="w-4 h-4" />
                <span className="sm:inline">Chat</span>
              </Button>
            </div>

            <div className="flex items-center gap-2 border-t sm:border-t-0 sm:border-l border-border pt-3 sm:pt-0 sm:pl-3 w-full sm:w-auto">
              <Input 
                placeholder="+91..." 
                className="flex-1 sm:w-32 h-11 bg-secondary/40 border-border rounded-xl text-foreground text-sm font-medium"
                value={testPhoneNumber}
                onChange={(e) => setTestPhoneNumber(e.target.value)}
              />
              <Button 
                variant="outline" 
                size="sm"
                className="h-11 rounded-xl border-border text-foreground hover:bg-secondary/40 font-bold px-4 active:scale-95 transition-all"
                onClick={handleCallTest}
                disabled={isCalling}
              >
                <Phone className="w-4 h-4" />
                <span className="hidden xs:inline">{isCalling ? '...' : 'Call'}</span>
              </Button>
            </div>

            <Button 
              className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-lg shadow-indigo-500/20 h-11 px-6 rounded-xl font-bold active:scale-95 transition-all" 
              onClick={handleSave} 
              disabled={loading}
            >
              <Save className="w-4 h-4" /> {loading ? '...' : 'Save Agent'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="bg-card border-border shadow-sm rounded-2xl overflow-hidden border">
              <CardHeader className="bg-secondary/20 border-b border-border">
                <CardTitle className="text-lg font-bold text-foreground">Quick Templates</CardTitle>
                <CardDescription className="text-muted-foreground">Start with a pre-configured agent for your business.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 p-6">
                {templates.map((t) => (
                  <Button
                    key={t.id}
                    variant={activeTemplate === t.id ? "default" : "outline"}
                    className={`w-full min-h-[200px] py-6 px-5 flex flex-col items-start justify-center rounded-3xl text-left transition-all duration-200 ${activeTemplate === t.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 border border-transparent' : 'border border-border bg-transparent hover:border-indigo-500/50 hover:bg-slate-950/10 text-foreground'}`}
                    onClick={() => applyTemplate(t.id)}
                  >
                    <span className="font-bold text-base sm:text-sm">{t.name}</span>
                  </Button>
                ))}
              </CardContent>
            </Card>

            <Card className="bg-card border-border shadow-sm rounded-2xl border">
              <CardHeader className="bg-secondary/20 border-b border-border flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-bold text-foreground">Core Configuration</CardTitle>
                  <CardDescription className="text-muted-foreground">Define how your agent identifies and behaves.</CardDescription>
                </div>
                {transcriptions.length > 0 && !showChat && !isTesting && (
                  <Button variant="ghost" size="sm" className="text-indigo-400 font-bold text-xs gap-1" onClick={() => setShowChat(true)}>
                    <MessageSquare className="w-3 h-3" /> View Chat
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-6 p-6">
                {(isTesting || showChat) && (
                  <div className="mb-6 flex flex-col h-[400px] border border-border rounded-3xl overflow-hidden bg-secondary/10">
                    <div className="bg-indigo-600 p-4 flex items-center justify-between shadow-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm">
                          <Zap className="text-white w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-white uppercase tracking-[0.2em]">{agent.name || 'AI Assistant'}</p>
                          <div className="flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <p className="text-[10px] text-white/70 font-bold uppercase tracking-widest">{isTesting ? 'On Call' : 'Online'}</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isTesting && <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30 text-[8px] font-black uppercase px-2 py-0.5 animate-pulse">Recording</Badge>}
                        <Button variant="ghost" size="icon" className="text-white/60 hover:text-white" onClick={() => setShowChat(false)}>
                          <XCircle className="w-5 h-5" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar bg-secondary/10">
                      {transcriptions.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-center p-8 opacity-40">
                          <MessageSquare className="w-12 h-12 mb-4 text-muted-foreground/30" />
                          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">No messages yet</p>
                          <p className="text-[10px] text-muted-foreground mt-2 leading-relaxed">Talk to your agent or type a message below.</p>
                        </div>
                      )}
                      {transcriptions.map((t, i) => (
                        <div key={i} className={`flex flex-col ${t.isUser ? 'items-end' : 'items-start'}`}>
                          <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                            t.isUser 
                              ? 'bg-secondary text-foreground rounded-tr-none border border-border' 
                              : 'bg-indigo-600 text-white rounded-tl-none font-medium'
                          }`}>
                            {t.text}
                          </div>
                          <span className="text-[8px] font-bold text-muted-foreground mt-1 uppercase tracking-widest px-1">{t.timestamp}</span>
                        </div>
                      ))}
                      {isTyping && (
                        <div className="flex items-start gap-2">
                          <div className="bg-secondary border border-border p-3 rounded-2xl rounded-tl-none shadow-sm flex gap-1">
                            <div className="w-1.5 h-1.5 bg-indigo-300 rounded-full animate-bounce [animation-delay:-0.3s]" />
                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                            <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" />
                          </div>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    <form onSubmit={handleSendMessage} className="p-4 bg-card border-t border-border flex items-center gap-3">
                      <Input 
                        placeholder="Type your message..." 
                        className="flex-1 h-12 bg-secondary/40 border-border text-foreground rounded-xl px-4 text-xs font-bold"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        disabled={isTesting}
                      />
                      <Button 
                        type="submit" 
                        size="icon" 
                        className="w-12 h-12 rounded-xl bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-500/20 shrink-0"
                        disabled={!chatInput.trim() || isTyping || isTesting}
                      >
                        <ArrowRight className="w-5 h-5 text-white" />
                      </Button>
                    </form>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Agent Name</Label>
                    <Input 
                      id="name" 
                      placeholder="e.g. Sarah from Support" 
                      className="bg-secondary/40 border-border h-12 rounded-xl text-foreground focus:ring-indigo-500"
                      value={agent.name}
                      onChange={(e) => setAgent({ ...agent, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="language" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Primary Language</Label>
                    <Input 
                      id="language" 
                      placeholder="e.g. English + Hindi" 
                      className="bg-secondary/40 border-border h-12 rounded-xl text-foreground"
                      value={agent.language}
                      onChange={(e) => setAgent({ ...agent, language: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="voice" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Voice Engine</Label>
                    <select 
                      id="voice" 
                      className="w-full bg-secondary/40 border border-border h-12 rounded-xl text-foreground px-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                      value={agent.voice || 'Polly.Aditi'}
                      onChange={(e) => setAgent({ ...agent, voice: e.target.value })}
                    >
                      <option value="Polly.Aditi" className="bg-background text-foreground">Aditi (Polly Hindi - High Quality)</option>
                      <option value="Polly.Aditi-Neural" className="bg-background text-foreground">Aditi Neural (Polly Hindi - Lifelike)</option>
                      <option value="alice" className="bg-background text-foreground">Alice (Standard Multilingual - Universal Fallback)</option>
                      <option value="Polly.Joanna" className="bg-background text-foreground">Joanna (Polly English)</option>
                      <option value="woman" className="bg-background text-foreground">Standard Woman (English Only)</option>
                      <option value="man" className="bg-background text-foreground">Standard Man (English Only)</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="personality" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Personality / Tone</Label>
                  <Input 
                    id="personality" 
                    placeholder="e.g. Professional, friendly, and empathetic" 
                    className="bg-secondary/40 border-border h-12 rounded-xl text-foreground"
                    value={agent.personality}
                    onChange={(e) => setAgent({ ...agent, personality: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="greeting" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Initial Voice Greeting (On Answer)</Label>
                    <span className="text-[10px] font-bold border border-emerald-900/40 text-emerald-400 bg-emerald-950/20 px-2 py-0.5 rounded-full uppercase tracking-widest">Supports Hindi / English</span>
                  </div>
                  <Input 
                    id="greeting" 
                    placeholder="e.g. नमस्ते, मैं ट्रुलाइन सोल्यूशंस से बात कर रहा हूँ। (Hello, I am speaking from Truline Solution.)" 
                    className="bg-secondary/40 border-border h-12 rounded-xl text-foreground"
                    value={agent.greeting || ''}
                    onChange={(e) => setAgent({ ...agent, greeting: e.target.value })}
                  />
                  <p className="text-[10px] text-muted-foreground font-medium">This is the first message the customer hears when they answer the call. Perfect for Hindi, English, or mix greetings.</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="prompt" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Agent Instructions (Prompt)</Label>
                    <span className="text-[10px] font-bold border border-border text-muted-foreground px-2 py-0.5 rounded-full uppercase tracking-widest">AI Logic</span>
                  </div>
                  <Textarea 
                    id="prompt" 
                    placeholder="Describe exactly what the agent should do, say, and how to handle different situations..." 
                    className="min-h-[200px] bg-secondary/40 border-border rounded-2xl p-4 leading-relaxed text-foreground"
                    value={agent.prompt}
                    onChange={(e) => setAgent({ ...agent, prompt: e.target.value })}
                  />
                </div>
              </CardContent>
            </Card>

            <Tabs defaultValue="bulk" className="w-full">
              <TabsList className="grid w-full grid-cols-3 bg-secondary p-1 rounded-2xl h-14">
                <TabsTrigger value="bulk" className="rounded-xl font-bold data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">Bulk Campaign</TabsTrigger>
                <TabsTrigger value="android" className="rounded-xl font-bold data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">USB Android</TabsTrigger>
                <TabsTrigger value="knowledge" className="rounded-xl font-bold data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">Knowledge Base</TabsTrigger>
              </TabsList>
              <TabsContent value="bulk" className="mt-6">
                <Card className="bg-card border-border shadow-sm rounded-2xl border">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg font-bold text-foreground">Bulk Call Campaign</CardTitle>
                        <CardDescription className="text-muted-foreground">Upload numbers or paste them to start a mass calling campaign.</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <input 
                          type="file" 
                          accept=".csv,.txt" 
                          className="hidden" 
                          ref={fileInputRef}
                          onChange={handleFileUpload}
                        />
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="rounded-xl border-border text-foreground hover:bg-secondary/40 gap-2 font-bold"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload className="w-4 h-4" /> Upload CSV
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Phone Numbers (One per line or comma separated)</Label>
                      <Textarea 
                        placeholder="+919876543210, +919988776655..." 
                        className="min-h-[150px] bg-secondary/40 border-border text-foreground rounded-2xl p-4 font-mono text-sm"
                        value={bulkNumbers}
                        onChange={(e) => setBulkNumbers(e.target.value)}
                      />
                    </div>

                    {isCampaignRunning && (
                      <div className="p-6 rounded-2xl bg-indigo-950/40 border border-indigo-900/50 space-y-4">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm font-bold text-indigo-300">Campaign in Progress...</p>
                          <p className="text-xs font-bold text-indigo-400">{Math.round((campaignProgress.completed / campaignProgress.total) * 100)}%</p>
                        </div>
                        <Progress value={(campaignProgress.completed / campaignProgress.total) * 100} className="h-3 bg-indigo-950" />
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div className="bg-card p-3 rounded-xl border border-border">
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">Total</p>
                            <p className="text-lg font-black text-foreground">{campaignProgress.total}</p>
                          </div>
                          <div className="bg-card p-3 rounded-xl border border-border">
                            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-tighter">Success</p>
                            <p className="text-lg font-black text-emerald-400">{campaignProgress.completed}</p>
                          </div>
                          <div className="bg-card p-3 rounded-xl border border-border">
                            <p className="text-[10px] font-bold text-rose-400 uppercase tracking-tighter">Failed</p>
                            <p className="text-lg font-black text-rose-400">{campaignProgress.failed}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <Button 
                      className="w-full h-14 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-lg shadow-lg shadow-indigo-500/20 gap-3"
                      onClick={handleStartCampaign}
                      disabled={isCampaignRunning}
                    >
                      {isCampaignRunning ? <Loader2 className="w-6 h-6 animate-spin" /> : <Zap className="w-6 h-6" />}
                      {isCampaignRunning ? 'Running Campaign...' : 'Start Bulk Campaign'}
                    </Button>
                    
                    <p className="text-[10px] text-center text-muted-foreground font-bold uppercase tracking-widest">
                      Note: Bulk calling requires a paid Twilio account with sufficient balance.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="android" className="mt-6">
                <Card className="bg-card border-border shadow-sm rounded-2xl border">
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <CardTitle className="text-lg font-bold text-foreground">USB Android Call Automation</CardTitle>
                        <CardDescription className="text-muted-foreground">Paste multiple numbers and dial them from your connected Android phone.</CardDescription>
                      </div>
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-900/40 bg-emerald-950/20 px-3 py-2 text-emerald-300">
                        <Smartphone className="w-4 h-4" />
                        <span className="text-[10px] font-black uppercase tracking-widest">USB Debugging</span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 space-y-2">
                      <p className="text-xs font-black uppercase tracking-widest">Android USB Dialer Active</p>
                      <p className="text-sm font-medium leading-relaxed">
                        USB Android normal phone dial karega. Receiver ko AI voice greeting sunani ho to upar phone number dal kar <span className="font-bold">Call</span> button use karein.
                      </p>
                      <p className="text-xs font-medium opacity-70">AI voice greeting: {agent.greeting || (agent.language?.toLowerCase().includes('hindi') ? 'me truline solution se baat kar raha hu' : 'Hello, I am speaking from Truline Solution.')} | Voice: {agent.voice || 'Polly.Aditi'}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-[1fr_180px] gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Phone Numbers</Label>
                        <Textarea
                          placeholder="9409342035&#10;9876543210&#10;+919876543210"
                          className="min-h-[170px] bg-secondary/40 border-border text-foreground rounded-2xl p-4 font-mono text-sm"
                          value={androidNumbers}
                          onChange={(e) => setAndroidNumbers(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="android-delay" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Delay Between Calls</Label>
                        <Input
                          id="android-delay"
                          type="number"
                          min="0"
                          max="120"
                          className="bg-secondary/40 border-border h-12 rounded-xl text-foreground"
                          value={androidDelay}
                          onChange={(e) => setAndroidDelay(Number(e.target.value))}
                        />
                        <p className="text-[10px] text-muted-foreground font-medium leading-relaxed">Seconds to wait after each dial command before the next number starts.</p>
                        {androidDevice && (
                          <div className="rounded-xl border border-border bg-secondary/30 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Device</p>
                            <p className="text-xs font-mono text-foreground mt-1 break-all">{androidDevice}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {(isAndroidCalling || androidProgress.total > 0) && (
                      <div className="p-6 rounded-2xl bg-secondary/30 border border-border space-y-4">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-bold text-foreground">{isAndroidCalling ? 'Android automation running...' : 'Android automation result'}</p>
                          <p className="text-xs font-bold text-muted-foreground">
                            {androidProgress.total ? Math.round(((androidProgress.completed + androidProgress.failed) / androidProgress.total) * 100) : 0}%
                          </p>
                        </div>
                        <Progress value={androidProgress.total ? ((androidProgress.completed + androidProgress.failed) / androidProgress.total) * 100 : 0} className="h-3" />
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div className="bg-card p-3 rounded-xl border border-border">
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">Total</p>
                            <p className="text-lg font-black text-foreground">{androidProgress.total}</p>
                          </div>
                          <div className="bg-card p-3 rounded-xl border border-border">
                            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-tighter">Issued</p>
                            <p className="text-lg font-black text-emerald-400">{androidProgress.completed}</p>
                          </div>
                          <div className="bg-card p-3 rounded-xl border border-border">
                            <p className="text-[10px] font-bold text-rose-400 uppercase tracking-tighter">Failed</p>
                            <p className="text-lg font-black text-rose-400">{androidProgress.failed}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <Button
                      className="w-full h-14 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-lg shadow-lg shadow-emerald-500/20 gap-3"
                      onClick={handleStartAndroidAutomation}
                      disabled={isAndroidCalling}
                    >
                      {isAndroidCalling ? <Loader2 className="w-6 h-6 animate-spin" /> : <Smartphone className="w-6 h-6" />}
                      {isAndroidCalling ? 'Dialing Numbers...' : 'Start Android Calls'}
                    </Button>

                    <p className="text-[10px] text-center text-muted-foreground font-bold uppercase tracking-widest">
                      Connect your Android phone with USB debugging enabled before starting.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="knowledge" className="mt-6">
                <Card className="bg-card border-border shadow-sm rounded-2xl border">
                  <CardHeader>
                    <CardTitle className="text-lg font-bold text-foreground">Knowledge Base</CardTitle>
                    <CardDescription className="text-muted-foreground">Upload documents or links to give your agent more information.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-12 text-center border-2 border-dashed border-border rounded-2xl m-6 bg-secondary/10">
                    <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                      <FileText className="w-8 h-8 text-muted-foreground/30" />
                    </div>
                    <p className="text-muted-foreground font-medium mb-6">No documents uploaded yet.</p>
                    <Button variant="outline" className="border-border text-foreground hover:bg-secondary/40 rounded-xl font-bold">Add Document</Button>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          <div className="space-y-8">
            <Card className="bg-card border-border shadow-sm rounded-2xl border">
              <CardHeader className="bg-secondary/20 border-b border-border">
                <CardTitle className="text-lg font-bold text-foreground">Voice Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6 p-6">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Voice Model</Label>
                  <div className="grid grid-cols-1 gap-3">
                    {['Standard Male', 'Standard Female', 'Premium Neural'].map((v) => (
                      <Button key={v} variant="outline" className="justify-start h-12 rounded-xl border-border hover:border-indigo-500/50 hover:bg-indigo-950/20 text-foreground font-bold text-sm">
                        <Mic className="w-4 h-4 mr-3 text-indigo-400" /> {v}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Speech Speed</Label>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-bold text-muted-foreground">0.5x</span>
                    <div className="h-2 flex-1 bg-secondary rounded-full overflow-hidden">
                      <div className="h-full w-1/2 bg-indigo-500 rounded-full" />
                    </div>
                    <span className="text-xs font-bold text-muted-foreground">2.0x</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-indigo-600 border-indigo-500 shadow-xl shadow-indigo-500/20 rounded-2xl border">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Zap className="w-5 h-5" /> Pro Service
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-indigo-100 text-sm leading-relaxed font-medium">
                  Unlock advanced features like real-time sentiment analysis, multi-agent coordination, and CRM integration.
                </p>
                <Button className="w-full bg-white text-indigo-600 hover:bg-indigo-50 rounded-xl font-black uppercase tracking-widest text-xs h-11">
                  Upgrade Now
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
