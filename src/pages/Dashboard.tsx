import DashboardLayout from '../components/DashboardLayout';

export default function Dashboard() {
  return (
    <DashboardLayout>
      <div className="dashboard-page-root">
        <div className="wrap">
          <div className="topbar">
            <div className="brand">
              <div className="brand-mark">
                <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
                  <path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4" />
                </svg>
              </div>
              <span className="brand-name">AI Voice Control Center</span>
            </div>
            <div className="top-right">
              <div className="chip">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 3" />
                </svg>
                03:17 PM
              </div>
              <div className="chip">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M3 10h18M8 2v4M16 2v4" />
                </svg>
                Wed, Jul 1, 2026
              </div>
              <div className="chip">
                <span className="dot-live" /> GMT+5:30
              </div>
              <div className="avatar">D</div>
            </div>
          </div>

          <div className="page-head">
            <h1>Dashboard</h1>
            <p>Monitor live conversations, steer assistant performance and keep your campaign engine moving.</p>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-top">
                <div className="stat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                </div>
                <span className="live-tag">
                  <span className="dot" />LIVE
                </span>
              </div>
              <div className="stat-label">Total Calls Today</div>
              <div className="stat-value">12,840</div>
              <div className="stat-delta">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M17 7L7 17M17 7H8M17 7v9" />
                </svg>
                +12.5% <span className="stat-sub">vs yesterday</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <div className="stat-icon cyan">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 20V10M18 20V4M6 20v-4" />
                  </svg>
                </div>
                <span className="live-tag">
                  <span className="dot" />LIVE
                </span>
              </div>
              <div className="stat-label">Active Campaigns</div>
              <div className="stat-value">28</div>
              <div className="stat-delta">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M17 7L7 17M17 7H8M17 7v9" />
                </svg>
                +8.3% <span className="stat-sub">vs last week</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <div className="stat-icon mint">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M23 6l-9.5 9.5-5-5L1 18" />
                    <path d="M17 6h6v6" />
                  </svg>
                </div>
                <span className="live-tag">
                  <span className="dot" />LIVE
                </span>
              </div>
              <div className="stat-label">Conversion Rate</div>
              <div className="stat-value">18.6%</div>
              <div className="stat-delta">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M17 7L7 17M17 7H8M17 7v9" />
                </svg>
                +4.2% <span className="stat-sub">vs last week</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <div className="stat-icon amber">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 3" />
                  </svg>
                </div>
                <span className="live-tag">
                  <span className="dot" />LIVE
                </span>
              </div>
              <div className="stat-label">Avg. Call Duration</div>
              <div className="stat-value">03:24</div>
              <div className="stat-delta">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M17 7L7 17M17 7H8M17 7v9" />
                </svg>
                +7.1% <span className="stat-sub">vs last week</span>
              </div>
            </div>
          </div>

          <div className="main-grid">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <div className="panel-title">
                    <span className="indicator" />
                    <h2>Live calls activity</h2>
                  </div>
                  <div className="panel-sub">Real-time feed of active AI conversations.</div>
                </div>
                <span className="live-tag">
                  <span className="dot" />LIVE
                </span>
              </div>
              <div className="panel-body">
                <div className="preview-row">
                  <div className="left">▶ PREVIEW MODE</div>
                  <div className="standby">
                    <span className="dot" />STANDBY
                  </div>
                </div>
                <div className="screen-frame">
                  <div className="grid-overlay" />
                  <div className="screen-caption">
                    <div className="icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="3" width="20" height="14" rx="2" />
                        <path d="M8 21h8M12 17v4" />
                      </svg>
                    </div>
                    <h4>Agent demo video</h4>
                    <p>Your screen recording plays automatically.</p>
                  </div>
                </div>
                <div className="waveband">
                  <div className="wave-label">
                    <span className="wave-dot" />
                    <span>Listening for signal</span>
                  </div>
                  <div className="wave-bars">
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>

              <div className="panel-head panel-head-bottom">
                <div className="panel-title">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                    <path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8" />
                  </svg>
                  <h2>Live transcript</h2>
                </div>
                <span className="waiting-tag">Waiting for call</span>
              </div>
              <div className="panel-body panel-body-compact">
                <div className="msg assistant">
                  <div className="msg-avatar">AI</div>
                  <div className="msg-content">
                    <div className="role">Assistant</div>
                    <p>Hello, I&apos;m ready to assist with your booking request.</p>
                  </div>
                </div>
                <div className="msg customer">
                  <div className="msg-avatar">C</div>
                  <div className="msg-content">
                    <div className="role">Customer</div>
                    <p>I want to know your availability for today.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <div className="panel-title">
                    <span className="indicator" />
                    <h2>Voice simulator console</h2>
                  </div>
                  <div className="panel-sub">Start a simulated call and test your assistant with live prompts.</div>
                </div>
                <div className="campaign-pill">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 3v18M6 8h11l-2 4 2 4H6" />
                  </svg>
                  Glamour Hair & Spa
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </div>
              </div>
              <div className="panel-body">
                <div className="console-card">
                  <div className="orbit">
                    <div className="ring-a" />
                    <div className="ring-b" />
                    <div className="core">
                      <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                        <path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8" />
                      </svg>
                    </div>
                  </div>
                  <h3>Voice console ready</h3>
                  <p>Press "Start simulated call" to hear the AI speak, test character logic and fine-tune your experience.</p>
                  <button className="btn-primary">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    Start simulated call
                  </button>
                  <div className="helper-text">Press to launch a live demo conversation and recording view.</div>
                </div>
                <div className="suggestions">
                  <div className="suggestion-chip">What features does Trueline offer?</div>
                  <div className="suggestion-chip">How can I set up a calling campaign?</div>
                  <div className="suggestion-chip">Tell me about your pricing plans</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
