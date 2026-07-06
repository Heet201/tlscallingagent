import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs } from '../lib/db';
import { db, auth } from '../lib/firebase';
import DashboardLayout from '../components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Mic, 
  Send, 
  Bot, 
  User, 
  ArrowLeft, 
  Loader2, 
  Zap, 
  MessageSquare, 
  Search, 
  Trash2, 
  Copy, 
  Check, 
  Volume2, 
  VolumeX, 
  Sparkles,
  PhoneCall,
  Activity,
  Plus
} from 'lucide-react';
import { Agent } from '../types/index';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { toast } from 'sonner';
import Markdown from 'react-markdown';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function Chat() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [allAgents, setAllAgents] = useState<Agent[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const user = auth.currentUser || (localStorage.getItem('demo_user') ? JSON.parse(localStorage.getItem('demo_user')!) : null);

  useEffect(() => {
    async function init() {
      if (!user) return;

      // Always fetch all agents to populate sidebar
      try {
        const q = query(
          collection(db, 'agents'),
          where('userId', '==', user.uid)
        );
        const querySnapshot = await getDocs(q);
        const loadedAgents = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Agent));
        setAllAgents(loadedAgents);

        if (id) {
          const selectedAgent = loadedAgents.find(a => a.id === id);
          if (selectedAgent) {
            setAgent(selectedAgent);
            setMessages([
              {
                role: 'assistant',
                content: `Hello! I am **${selectedAgent.name}**, your personalized AI Assistant. I have initialized my knowledge base and tone based on your settings. Let's begin the simulation!`,
                timestamp: new Date()
              }
            ]);
          } else {
            // Try fetching from db
            const docRef = doc(db, 'agents', id);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
              const fetchedAgent = { id: docSnap.id, ...docSnap.data() } as Agent;
              setAgent(fetchedAgent);
              setMessages([
                {
                  role: 'assistant',
                  content: `Hello! I am **${fetchedAgent.name}**, your personalized AI Assistant. I have initialized my knowledge base and tone based on your settings. Let's begin the simulation!`,
                  timestamp: new Date()
                }
              ]);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching agents:', error);
        toast.error('Failed to load agents');
      }
      setLoading(false);
    }
    init();
  }, [id, user?.uid]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const handleSend = async (customText?: string) => {
    const textToSend = customText || input;
    if (!textToSend.trim() || !agent || sending) return;

    const userMessage: Message = {
      role: 'user',
      content: textToSend,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    if (!customText) setInput('');
    setSending(true);

    try {
      const ai = new GoogleGenAI({ apiKey: localStorage.getItem('gemini_api_key') || (process.env as any).GEMINI_API_KEY });
      
      const chatHistory = messages.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }));

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          ...chatHistory,
          { role: 'user', parts: [{ text: textToSend }] }
        ],
        config: {
          systemInstruction: agent.prompt || `You are ${agent.name}, a helpful AI assistant. Personality: ${agent.personality}`,
          temperature: 0.7,
        },
      });

      const aiText = response.text || "I'm sorry, I couldn't process that.";
      
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: aiText,
        timestamp: new Date()
      }]);
    } catch (error) {
      console.error('Chat error:', error);
      toast.error('AI is taking a break. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleClearChat = () => {
    if (!agent) return;
    setMessages([
      {
        role: 'assistant',
        content: `Conversation restarted! I am **${agent.name}**. How can I help you?`,
        timestamp: new Date()
      }
    ]);
    toast.success('Conversation history cleared');
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedId(idx);
    toast.success('Response copied to clipboard!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getSuggestedPrompts = (agentName: string) => {
    const name = agentName.toLowerCase();
    if (name.includes('salon') || name.includes('hair') || name.includes('spa') || name.includes('glamour')) {
      return [
        "What services do you offer and what are the prices?",
        "I'd like to book a haircut for Saturday afternoon.",
        "What are your working hours?"
      ];
    }
    if (name.includes('gym') || name.includes('fitness') || name.includes('iron')) {
      return [
        "What membership options do you have?",
        "Do you offer yoga or kickboxing classes?",
        "Can I book a free trial pass?"
      ];
    }
    if (name.includes('real') || name.includes('property') || name.includes('swift')) {
      return [
        "What hot properties are available?",
        "I want to book a viewing for a 2BHK downtown.",
        "What budget is required for suburban villas?"
      ];
    }
    return [
      "What services do you offer?",
      "How can I schedule an appointment?",
      "What are the benefits of choosing you?"
    ];
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mb-4" />
          <p className="text-muted-foreground font-semibold uppercase tracking-widest text-xs">Initializing Voice Agent Personality...</p>
        </div>
      </DashboardLayout>
    );
  }

  // List Screen when no Agent ID is chosen
  if (!id) {
    return (
      <DashboardLayout>
        <div className="space-y-8 max-w-6xl mx-auto py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-4xl font-black tracking-tight text-foreground flex items-center gap-3">
                <Sparkles className="text-indigo-500 w-8 h-8 animate-pulse" /> Live Simulator
              </h1>
              <p className="text-muted-foreground mt-1 text-sm md:text-base font-medium">
                Test and interact with your custom AI voice receptionists before deploying.
              </p>
            </div>
            <Button 
              onClick={() => navigate('/agents')} 
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl h-12 px-6 gap-2 shrink-0 active:scale-95 transition-transform shadow-lg shadow-indigo-600/20"
            >
              <Plus className="w-5 h-5" /> Manage Agents
            </Button>
          </div>

          {allAgents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {allAgents.map((a, i) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card 
                    className="bg-card border-border rounded-3xl overflow-hidden hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/5 transition-all duration-300 cursor-pointer group border flex flex-col h-full"
                    onClick={() => navigate(`/chat/${a.id}`)}
                  >
                    <div className="h-2 bg-linear-to-r from-indigo-500 via-purple-500 to-pink-500 w-full" />
                    <CardHeader className="p-6 md:p-8 flex-1">
                      <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center mb-5 text-indigo-600 group-hover:scale-110 transition-transform duration-300 border border-indigo-100">
                        <Bot className="w-6 h-6" />
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className="text-xl font-bold text-foreground capitalize truncate">{a.name}</CardTitle>
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      </div>
                      <p className="text-xs font-semibold text-muted-foreground line-clamp-2 mt-1 min-h-[32px]">
                        {a.personality || "Friendly AI receptionist designed to answer customer queries."}
                      </p>
                      
                      <div className="mt-4 pt-4 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground font-semibold">
                        <span className="flex items-center gap-1">Voice: <b className="text-foreground">{a.voice || "Ally"}</b></span>
                        <span className="flex items-center gap-1">Lang: <b className="text-foreground">{a.language || "English"}</b></span>
                      </div>
                    </CardHeader>
                    <CardContent className="px-6 md:px-8 pb-6 md:pb-8 pt-0">
                      <Button className="w-full bg-secondary hover:bg-indigo-600 hover:text-white text-foreground rounded-2xl h-12 font-bold gap-2 transition-all">
                        <MessageSquare className="w-4 h-4" /> Start Simulator
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <Card className="bg-card border-border border-dashed border-2 rounded-3xl p-16 text-center max-w-2xl mx-auto">
              <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-border">
                <Search className="w-8 h-8 text-muted-foreground/40" />
              </div>
              <h2 className="text-2xl font-black text-foreground mb-2">No agents active</h2>
              <p className="text-muted-foreground max-w-sm mx-auto mb-8 font-medium">Create your first custom AI voice receptionist agent to test them live in the sandbox.</p>
              <Button onClick={() => navigate('/agents')} className="rounded-2xl h-12 px-8 font-bold bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/20 active:scale-95 transition-transform">Create New Agent</Button>
            </Card>
          )}
        </div>
      </DashboardLayout>
    );
  }

  if (!agent) {
    return (
      <DashboardLayout>
        <div className="text-center py-20 max-w-md mx-auto">
          <h2 className="text-2xl font-black text-foreground">Voice agent session error</h2>
          <p className="text-muted-foreground mt-2 font-medium">The selected AI receptionist session could not be established.</p>
          <Button onClick={() => navigate('/chat')} className="mt-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl h-11 px-6">Go back to Simulator</Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout fullWidth={true}>
      <div className="w-full h-full flex gap-6 flex-1 min-h-0">
        
        {/* Left Side: Agents List Sidebar (Collapses on Tablet/Mobile) */}
        <div className="hidden lg:flex w-72 shrink-0 flex-col bg-card border border-border rounded-[32px] p-6 space-y-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
              <Bot className="w-5 h-5 text-indigo-500" /> Active Agents
            </h2>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate('/chat')} 
              className="rounded-full bg-secondary hover:bg-secondary/80 h-8 w-8 text-foreground"
              title="Overview"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </div>
          <div className="overflow-y-auto space-y-3 flex-1 pr-1">
            {allAgents.map((a) => {
              const isActive = a.id === agent.id;
              return (
                <button
                  key={a.id}
                  onClick={() => navigate(`/chat/${a.id}`)}
                  className={cn(
                    "w-full text-left p-3.5 rounded-2xl border transition-all flex items-center gap-3 group relative overflow-hidden",
                    isActive 
                      ? "bg-indigo-950/40 border-indigo-500/40 text-indigo-200" 
                      : "bg-transparent border-border text-foreground hover:bg-secondary/40 hover:border-border/80"
                  )}
                >
                  <div className={cn(
                    "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-colors",
                    isActive 
                      ? "bg-indigo-600 text-white border-indigo-500" 
                      : "bg-secondary text-muted-foreground border-border group-hover:text-indigo-600 group-hover:border-indigo-200"
                  )}>
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm truncate capitalize">{a.name}</p>
                    <p className="text-[10px] font-medium text-muted-foreground/80 uppercase tracking-widest truncate">{a.voice || "Ally"} • {a.language || "English"}</p>
                  </div>
                  {isActive && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
                  )}
                </button>
              );
            })}
          </div>
          <div className="pt-4 border-t border-border">
            <Button 
              onClick={() => navigate('/agents')} 
              variant="outline" 
              className="w-full h-11 rounded-2xl font-bold border-dashed border-2 hover:border-indigo-500 hover:text-indigo-600 transition-all gap-2"
            >
              <Plus className="w-4 h-4" /> Create Agent
            </Button>
          </div>
        </div>

        {/* Right Side: Chat Container */}
        <div className="flex-1 flex flex-col h-full min-w-0">
          
          {/* Conversational Header */}
          <div className="flex items-center justify-between bg-card border border-border px-5 py-4 rounded-3xl mb-4 shadow-sm">
            <div className="flex items-center gap-3.5 min-w-0">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => navigate('/chat')}
                className="lg:hidden rounded-full bg-secondary hover:bg-secondary/85 h-9 w-9 text-foreground"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div className="w-10 h-10 md:w-11 md:h-11 bg-indigo-950/50 rounded-2xl flex items-center justify-center text-indigo-400 shrink-0 border border-indigo-500/30">
                <Bot className="w-5 h-5 md:w-6 md:h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base md:text-lg font-bold text-foreground tracking-tight capitalize truncate max-w-[150px] md:max-w-none">{agent.name}</h1>
                  <Badge className="bg-emerald-950/40 text-emerald-400 border-emerald-500/30 border flex items-center gap-1 text-[10px] py-0.5 px-2 font-bold rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Simulated Call
                  </Badge>
                </div>
                <p className="text-muted-foreground text-[11px] font-semibold uppercase tracking-widest truncate">Voice: {agent.voice || "Ally"} ({agent.language || "English"})</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1.5 md:gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsMuted(!isMuted)}
                className={cn(
                  "rounded-full h-10 w-10 text-muted-foreground",
                  isMuted ? "bg-red-50 text-red-500 hover:bg-red-100/80" : "bg-secondary hover:bg-secondary/80"
                )}
                title={isMuted ? "Unmute Voice Simulator" : "Mute Voice Simulator"}
              >
                {isMuted ? <VolumeX className="w-4.5 h-4.5" /> : <Volume2 className="w-4.5 h-4.5" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleClearChat}
                className="rounded-full bg-secondary hover:bg-red-50 hover:text-red-600 h-10 w-10 text-muted-foreground transition-all"
                title="Reset Conversation"
              >
                <Trash2 className="w-4.5 h-4.5" />
              </Button>
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-950/40 border border-indigo-500/30 rounded-xl text-indigo-400 font-bold text-[10px] uppercase tracking-wider">
                <Activity className="w-3.5 h-3.5 animate-pulse text-indigo-400" /> Live Response
              </div>
            </div>
          </div>

          {/* Conversation Bubble Stream */}
          <Card className="flex-1 overflow-hidden border-border shadow-md rounded-3xl bg-card flex flex-col border">
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-5 md:p-8 space-y-6 scroll-smooth bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]"
            >
              <AnimatePresence initial={false}>
                {messages.map((message, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, scale: 0.96, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    className={cn(
                      "flex w-full",
                      message.role === 'user' ? "justify-end" : "justify-start"
                    )}
                  >
                    <div className={cn(
                      "max-w-[85%] md:max-w-[75%] flex gap-3.5 items-start",
                      message.role === 'user' ? "flex-row-reverse" : "flex-row"
                    )}>
                      {/* Avatar */}
                      <div className={cn(
                        "w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border",
                        message.role === 'user' 
                          ? "bg-indigo-600 text-white border-indigo-500 shadow-indigo-600/10" 
                          : "bg-card text-indigo-600 border-border"
                      )}>
                        {message.role === 'user' ? <User className="w-4.5 h-4.5" /> : <Bot className="w-4.5 h-4.5" />}
                      </div>

                      {/* Bubble Text */}
                      <div className="space-y-1">
                        <div className={cn(
                          "px-5 py-3.5 rounded-2xl shadow-sm border relative group",
                          message.role === 'user'
                            ? "bg-indigo-600 text-white rounded-tr-none border-indigo-500 shadow-indigo-600/10"
                            : "bg-card text-foreground rounded-tl-none border-border"
                        )}>
                          <div className="prose prose-sm dark:prose-invert break-words leading-relaxed text-sm md:text-base font-normal">
                            {message.role === 'user' ? (
                              <p className="whitespace-pre-wrap">{message.content}</p>
                            ) : (
                              <div className="markdown-body">
                                <Markdown
                                  components={{
                                    p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                                    ul: ({node, ...props}) => <ul className="list-disc pl-4 mb-2 space-y-1" {...props} />,
                                    ol: ({node, ...props}) => <ol className="list-decimal pl-4 mb-2 space-y-1" {...props} />,
                                    strong: ({node, ...props}) => <strong className="font-bold text-indigo-600" {...props} />,
                                    code: ({node, ...props}) => <code className="bg-secondary px-1 py-0.5 rounded text-xs font-mono" {...props} />,
                                  }}
                                >
                                  {message.content}
                                </Markdown>
                              </div>
                            )}
                          </div>

                          {/* Quick copy option */}
                          {message.role === 'assistant' && (
                            <button
                              onClick={() => copyToClipboard(message.content, idx)}
                              className="absolute -right-3 -bottom-3 bg-card border border-border rounded-lg p-1.5 opacity-0 group-hover:opacity-100 hover:bg-secondary transition-all shadow-md text-muted-foreground hover:text-foreground"
                              title="Copy response"
                            >
                              {copiedId === idx ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                        <p className={cn(
                          "text-[9px] font-bold uppercase tracking-wider text-muted-foreground/70 px-1",
                          message.role === 'user' ? "text-right" : "text-left"
                        )}>
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {sending && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="bg-card border border-border px-5 py-3.5 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-3">
                    <div className="flex gap-1.5 items-center">
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" />
                    </div>
                    {/* Simulated pulse soundwave graphic */}
                    <div className="flex items-center gap-0.5 h-3 px-1 border-l border-border pl-3">
                      <span className="w-0.5 h-2 bg-indigo-500 rounded-full animate-pulse" />
                      <span className="w-0.5 h-3 bg-indigo-500 rounded-full animate-pulse [animation-delay:0.1s]" />
                      <span className="w-0.5 h-1.5 bg-indigo-500 rounded-full animate-pulse [animation-delay:0.2s]" />
                      <span className="w-0.5 h-2.5 bg-indigo-500 rounded-full animate-pulse [animation-delay:0.3s]" />
                    </div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{agent.name} is speaking...</span>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Quick Suggestions (Render only if the chat is young) */}
            {messages.length <= 2 && !sending && (
              <div className="px-5 md:px-8 py-3 border-t border-border bg-secondary/10 flex flex-wrap gap-2 items-center">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mr-1">Suggestions:</span>
                {getSuggestedPrompts(agent.name).map((promptText, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(promptText)}
                    className="text-xs font-semibold bg-card border border-border hover:border-indigo-500 hover:text-indigo-600 px-3 py-1.5 rounded-full transition-all text-muted-foreground hover:shadow-sm"
                  >
                    {promptText}
                  </button>
                ))}
              </div>
            )}

            {/* Active input actions */}
            <div className="p-4 md:p-6 bg-card border-t border-border">
              <div className="flex items-center gap-3 relative">
                <div className="flex-1 relative">
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={`Speak or type a response to ${agent.name}...`}
                    className="h-14 rounded-2xl border-border pr-16 pl-12 bg-secondary/20 focus:bg-secondary/40 focus:border-indigo-500 transition-all font-medium text-foreground text-sm border"
                  />
                  <Mic className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  
                  {/* Styled send button */}
                  <Button 
                    onClick={() => handleSend()}
                    disabled={!input.trim() || sending}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white p-0 shadow-lg active:scale-95 transition-transform"
                  >
                    {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              <p className="text-center mt-3 text-muted-foreground text-[10px] font-bold uppercase tracking-wider">
                Interactive simulator • Active voice configuration is simulated
              </p>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

function Badge({ children, className }: { children: React.ReactNode, className?: string }) {
  return (
    <span className={className}>
      {children}
    </span>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
