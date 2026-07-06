import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import { collection, query, where, getDocs, deleteDoc, doc, updateDoc } from '../lib/db';
import { db, auth } from '../lib/firebase';
import { toast } from 'sonner';

interface AgentDisplay {
  id: string;
  name: string;
  description: string;
  date: string;
  model: string;
  language: string;
  live: boolean;
  isSample: boolean;
  prompt?: string;
}

const agentSamples = [
  {
    name: 'Swift Properties',
    description: 'Clear, informative, and persuasive real estate assistant.',
    date: '6/23/2026',
    model: 'Standard HD',
    language: 'English',
    live: true,
  },
  {
    name: 'Glamour Hair & Spa',
    description: 'Professional, friendly, and helpful salon assistant.',
    date: '6/20/2026',
    model: 'Standard HD',
    language: 'English',
    live: true,
  },
  {
    name: 'Iron Fitness Gym',
    description: 'Motivating, energetic, and knowledgeable workout assistant.',
    date: '6/19/2026',
    model: 'Standard HD',
    language: 'English',
    live: true,
  },
  {
    name: 'Agent Classic',
    description: 'Friendly, helpful, and professional assistant.',
    date: '7/1/2026',
    model: 'Standard HD',
    language: 'English',
    live: false,
  },
];

const templates = [
  { name: 'Glamour Hair & Spa', tag: 'Salon' },
  { name: 'Iron Fitness Gym', tag: 'Gym' },
  { name: 'The Spice Route', tag: 'Restaurant' },
  { name: 'Swift Properties', tag: 'Real Estate' },
  { name: '365 CRM', tag: 'SaaS' },
];

export default function Agents() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentDisplay[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAgents = async () => {
      const initialAgents: AgentDisplay[] = agentSamples.map(sample => ({
        ...sample,
        id: `sample-${sample.name.toLowerCase().replace(/\s+/g, '-')}`,
        isSample: true,
      }));

      try {
        const user = auth.currentUser || (localStorage.getItem('demo_user') ? JSON.parse(localStorage.getItem('demo_user')!) : null);
        if (user) {
          const q = query(
            collection(db, 'agents'),
            where('userId', '==', user.uid)
          );
          const querySnapshot = await getDocs(q);
          const customAgents: AgentDisplay[] = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
              id: doc.id,
              name: data.name,
              description: data.personality || data.prompt || 'Custom voice assistant.',
              date: data.createdAt ? new Date(data.createdAt).toLocaleDateString() : new Date().toLocaleDateString(),
              model: data.voice || 'Standard HD',
              language: data.language || 'English',
              live: data.isActive !== undefined ? data.isActive : true,
              isSample: false,
              prompt: data.prompt || '',
            };
          });
          setAgents([...customAgents, ...initialAgents]);
        } else {
          setAgents(initialAgents);
        }
      } catch (error) {
        console.error('Error fetching custom agents:', error);
        setAgents(initialAgents);
      } finally {
        setLoading(false);
      }
    };

    fetchAgents();
  }, []);

  const handleToggle = async (agent: AgentDisplay) => {
    const newLiveState = !agent.live;
    
    setAgents(prev => prev.map(a => {
      if (a.id === agent.id) {
        return { ...a, live: newLiveState };
      }
      return a;
    }));

    if (!agent.isSample) {
      try {
        const agentRef = doc(db, 'agents', agent.id);
        await updateDoc(agentRef, { isActive: newLiveState });
        toast.success(`${agent.name} is now ${newLiveState ? 'active' : 'inactive'}`);
      } catch (error) {
        console.error('Error updating status:', error);
        toast.error('Failed to update status');
        setAgents(prev => prev.map(a => {
          if (a.id === agent.id) {
            return { ...a, live: !newLiveState };
          }
          return a;
        }));
      }
    } else {
      toast.success(`${agent.name} status updated (Demo)`);
    }
  };

  const handleEdit = (agent: AgentDisplay) => {
    if (agent.isSample) {
      navigate('/agents/new', { 
        state: { 
          template: {
            name: agent.name,
            personality: agent.description,
            prompt: agent.prompt || agent.description,
            language: agent.language,
            voice: agent.model
          } 
        } 
      });
    } else {
      navigate(`/agents/${agent.id}`);
    }
  };

  const handleDelete = async (agent: AgentDisplay) => {
    if (agent.isSample) {
      setAgents(prev => prev.filter(a => a.id !== agent.id));
      toast.success(`${agent.name} removed from view.`);
      return;
    }

    if (!window.confirm(`Are you sure you want to delete "${agent.name}"?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'agents', agent.id));
      setAgents(prev => prev.filter(a => a.id !== agent.id));
      toast.success(`${agent.name} deleted successfully.`);
    } catch (error) {
      console.error('Error deleting agent:', error);
      toast.error('Failed to delete agent');
    }
  };

  return (
    <DashboardLayout>
      <div className="dashboard-page-root">
        <div className="orb orb-a" />
        <div className="orb orb-b" />
        <div className="orb orb-c" />
        <div className="wrap">
          <div className="page-head agents-head">
            <div className="hero-copy">
              <div className="hero-icon">
                <svg viewBox="0 0 100 100" className="hero-icon-animated-svg" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="ai-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#7c5cff" />
                      <stop offset="50%" stopColor="#9065ff" />
                      <stop offset="100%" stopColor="#22d3ee" />
                    </linearGradient>
                    <linearGradient id="gold-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FCC419" />
                      <stop offset="100%" stopColor="#F59E0B" />
                    </linearGradient>
                    <radialGradient id="glow-gradient" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#7c5cff" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#7c5cff" stopOpacity={0} />
                    </radialGradient>
                    <filter id="svg-glow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {/* Ambient glowing core background */}
                  <circle cx="50" cy="50" r="28" fill="url(#glow-gradient)" filter="url(#svg-glow)" className="core-background-glow" />

                  {/* Outer glowing pulsing/spinning rings */}
                  <circle cx="50" cy="50" r="44" className="ring-outer" stroke="url(#ai-gradient)" strokeWidth="1.2" fill="none" opacity={0.35} strokeDasharray="4 8" />
                  <circle cx="50" cy="50" r="38" className="ring-inner" stroke="url(#ai-gradient)" strokeWidth="1" fill="none" opacity={0.5} />
                  
                  {/* Fluid ripple rings expanding outwards */}
                  <circle cx="50" cy="50" r="26" className="ripple-ring ripple-1" stroke="url(#ai-gradient)" strokeWidth="1" fill="none" />
                  <circle cx="50" cy="50" r="26" className="ripple-ring ripple-2" stroke="url(#ai-gradient)" strokeWidth="1.5" fill="none" />
                  
                  {/* Dancing voice wave bars */}
                  <g className="wave-bars-left" fill="url(#ai-gradient)">
                    <rect x="18" y="42" width="2.5" height="16" rx="1.25" className="wave-bar bar-1" />
                    <rect x="24" y="35" width="2.5" height="30" rx="1.25" className="wave-bar bar-2" />
                    <rect x="30" y="38" width="2.5" height="24" rx="1.25" className="wave-bar bar-3" />
                  </g>
                  <g className="wave-bars-right" fill="url(#ai-gradient)">
                    <rect x="67.5" y="38" width="2.5" height="24" rx="1.25" className="wave-bar bar-3" />
                    <rect x="73.5" y="35" width="2.5" height="30" rx="1.25" className="wave-bar bar-2" />
                    <rect x="79.5" y="42" width="2.5" height="16" rx="1.25" className="wave-bar bar-1" />
                  </g>

                  {/* Glowing center microphone */}
                  <g className="mic-group">
                    {/* Capsule */}
                    <rect x="42" y="30" width="16" height="26" rx="8" stroke="url(#gold-gradient)" strokeWidth="3" fill="#12182b" />
                    {/* Voice grill line detail */}
                    <line x1="46" y1="36" x2="54" y2="36" stroke="#FCC419" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" />
                    <line x1="46" y1="41" x2="54" y2="41" stroke="#FCC419" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" />
                    {/* Stand */}
                    <path d="M35 43a15 15 0 0 0 30 0" stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                    <line x1="50" y1="58" x2="50" y2="66" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="42" y1="66" x2="58" y2="66" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                  </g>
                </svg>
              </div>
              <div className="hero-text">
                <h1>AI Agents</h1>
                <p>Manage and configure your custom voice personalities.</p>
              </div>
            </div>
            <button className="create-btn hero-create-btn" onClick={() => navigate('/agents/new')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
              <span>Create New Agent</span>
            </button>
          </div>

          <div className="section-label">
            Your assistants
            <div className="line" />
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="agent-grid">
              {agents.map((agent) => (
                <div key={agent.id} className={`agent-card${agent.live ? ' live' : ''}`}>
                  <div className="card-top">
                    <div className="mic-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/></svg>
                    </div>
                    {agent.live && agent.isSample ? (
                      <span className="lang-badge">{agent.language}</span>
                    ) : (
                      <div 
                        className={`toggle${agent.live ? ' on' : ''}`} 
                        onClick={() => handleToggle(agent)}
                      />
                    )}
                  </div>
                  <div className="agent-name">{agent.name}</div>
                  <div className="agent-desc">{agent.description}</div>
                  <div className="meta-row">
                    <div className="meta-item"><span className="k">Created on</span><span className="v">{agent.date}</span></div>
                    <div className="meta-item"><span className="k">Voice model</span><span className="v">{agent.model}</span></div>
                  </div>
                  <div className="card-actions">
                    <button className="live-chat-btn" onClick={() => navigate(agent.isSample ? '/chat' : `/chat/${agent.id}`)}>
                      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                      Live Chat
                    </button>
                    <button 
                      className="icon-btn" 
                      onClick={() => handleEdit(agent)}
                      title="Edit Agent"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>
                      </svg>
                    </button>
                    <button 
                      className="icon-btn danger" 
                      onClick={() => handleDelete(agent)}
                      title="Delete Agent"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="templates-head">
            <div className="spark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l1.5 5L19 9l-5.5 2L12 16l-1.5-5L5 9l5.5-2z"/></svg></div>
            <h2>Quick Start Templates</h2>
          </div>
          <p className="templates-sub">Real-world working examples for your next assistant.</p>

          <div className="template-grid">
            {templates.map((template) => (
              <div key={template.name} className="template-card">
                <div className="template-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 5v14M18 5v14M2 9h4M18 9h4M2 15h4M18 15h4"/></svg></div>
                <div className="template-name">{template.name}</div>
                <div className="template-tag">{template.tag}</div>
                <button className="import-btn" onClick={() => navigate('/agents/new')}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M6 11l6 6 6-6M4 21h16"/></svg>
                  Import Template
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
