import { useEffect } from 'react';
import DashboardLayout from '../components/DashboardLayout';

export default function Dashboard() {
  useEffect(() => {
    document.querySelectorAll<HTMLElement>('.toggle').forEach((t, i) => {
      if (i === 2 || i === 3) t.classList.add('on');
      t.addEventListener('click', () => t.classList.toggle('on'));
    });
  }, []);

  return (
    <DashboardLayout>
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <div className="orb orb-c" />
      <div className="wrap dashboard-new">
        <div className="page-head">
          <div>
            <div className="titles">
              <div className="head-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/></svg>
              </div>
              <h1>AI Agents</h1>
            </div>
            <p>Manage and configure your custom voice personalities.</p>
          </div>
          <button className="create-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
            <span>Create New Agent</span>
          </button>
        </div>

        <div className="section-label">
          Your agents
          <div className="line" />
        </div>

        <div className="agent-grid">
          <div className="agent-card">
            <div className="card-top">
              <div className="mic-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/></svg>
              </div>
              <div className="toggle" />
            </div>
            <div className="agent-name">Agent</div>
            <div className="agent-desc">Friendly, helpful, and professional...</div>
            <div className="meta-row">
              <div className="meta-item"><span className="k">Created on</span><span className="v">7/1/2026</span></div>
              <div className="meta-item"><span className="k">Voice model</span><span className="v">Standard HD</span></div>
            </div>
            <div className="card-actions">
              <button className="live-chat-btn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Live Chat</button>
              <div className="icon-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg></div>
              <div className="icon-btn danger"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></div>
            </div>
          </div>

          <div className="agent-card">
            <div className="card-top">
              <div className="mic-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/></svg>
              </div>
              <div className="toggle" />
            </div>
            <div className="agent-name">&nbsp;</div>
            <div className="agent-desc">Created on 7/1/2026</div>
            <div className="meta-row">
              <div className="meta-item"><span className="k">Created on</span><span className="v">6/23/2026</span></div>
              <div className="meta-item"><span className="k">Voice model</span><span className="v">Standard HD</span></div>
            </div>
            <div className="card-actions">
              <button className="live-chat-btn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Live Chat</button>
              <div className="icon-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg></div>
              <div className="icon-btn danger"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></div>
            </div>
          </div>

          <div className="agent-card live">
            <div className="card-top">
              <div className="mic-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/></svg>
              </div>
              <span className="lang-badge">English</span>
            </div>
            <div className="agent-name">Swift Properties</div>
            <div className="agent-desc">Clear, informative, and persuasive real...</div>
            <div className="meta-row">
              <div className="meta-item"><span className="k">Created on</span><span className="v">6/23/2026</span></div>
              <div className="meta-item"><span className="k">Voice model</span><span className="v">Standard HD</span></div>
            </div>
            <div className="card-actions">
              <button className="live-chat-btn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Live Chat</button>
              <div className="icon-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg></div>
              <div className="icon-btn danger"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></div>
            </div>
          </div>

          <div className="agent-card live">
            <div className="card-top">
              <div className="mic-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/></svg></div>
              <span className="lang-badge">English</span>
            </div>
            <div className="agent-name">Glamour Hair & Spa</div>
            <div className="agent-desc">Professional, friendly, and helpful salon...</div>
            <div className="meta-row">
              <div className="meta-item"><span className="k">Created on</span><span className="v">6/20/2026</span></div>
              <div className="meta-item"><span className="k">Voice model</span><span className="v">Standard HD</span></div>
            </div>
            <div className="card-actions">
              <button className="live-chat-btn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Live Chat</button>
              <div className="icon-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg></div>
              <div className="icon-btn danger"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></div>
            </div>
          </div>

          <div className="agent-card live">
            <div className="card-top">
              <div className="mic-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/></svg></div>
              <span className="lang-badge">English</span>
            </div>
            <div className="agent-name">Iron Fitness Gym</div>
            <div className="agent-desc">Motivating, energetic, and knowledgeable...</div>
            <div className="meta-row">
              <div className="meta-item"><span className="k">Created on</span><span className="v">6/19/2026</span></div>
              <div className="meta-item"><span className="k">Voice model</span><span className="v">Standard HD</span></div>
            </div>
            <div className="card-actions">
              <button className="live-chat-btn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Live Chat</button>
              <div className="icon-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg></div>
              <div className="icon-btn danger"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></div>
            </div>
          </div>
        </div>

        <div className="templates-head">
          <div className="spark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l1.5 5L19 9l-5.5 2L12 16l-1.5-5L5 9l5.5-2z"/></svg></div>
          <h2>Quick Start Templates</h2>
        </div>
        <p className="templates-sub">Real-world working examples for various industries.</p>

        <div className="template-grid">
          <div className="template-card">
            <div className="template-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12"/></svg></div>
            <div className="template-name">Glamour Hair & Spa</div>
            <div className="template-tag">Salon</div>
            <button className="import-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M6 11l6 6 6-6M4 21h16"/></svg>Import Template</button>
          </div>

          <div className="template-card">
            <div className="template-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 5v14M18 5v14M2 9h4M18 9h4M2 15h4M18 15h4"/></svg></div>
            <div className="template-name">Iron Fitness Gym</div>
            <div className="template-tag">Gym</div>
            <button className="import-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M6 11l6 6 6-6M4 21h16"/></svg>Import Template</button>
          </div>

          <div className="template-card">
            <div className="template-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg></div>
            <div className="template-name">The Spice Route</div>
            <div className="template-tag">Restaurant</div>
            <button className="import-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M6 11l6 6 6-6M4 21h16"/></svg>Import Template</button>
          </div>

          <div className="template-card">
            <div className="template-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-6 9 6v11a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-5H9v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/></svg></div>
            <div className="template-name">Swift Properties</div>
            <div className="template-tag">Real Estate</div>
            <button className="import-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M6 11l6 6 6-6M4 21h16"/></svg>Import Template</button>
          </div>

          <div className="template-card">
            <div className="template-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/></svg></div>
            <div className="template-name">365 CRM</div>
            <div className="template-tag">SaaS</div>
            <button className="import-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M6 11l6 6 6-6M4 21h16"/></svg>Import Template</button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
