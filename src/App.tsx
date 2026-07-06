/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './lib/firebase';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import Agents from './pages/Agents';
import AgentBuilder from './pages/AgentBuilder';
import CallLogs from './pages/CallLogs';
import Campaigns from './pages/Campaigns';
import Settings from './pages/Settings';
import Chat from './pages/Chat';
import Aamantranam from './pages/Aamantranam';
import { Toaster } from '@/components/ui/sonner';
import { Zap } from 'lucide-react';
import { TruelineLogo } from './components/TruelineLogo';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Check for local demo user session first (instant loading)
    const localUser = localStorage.getItem('demo_user');
    if (localUser) {
      try {
        setUser(JSON.parse(localUser));
        setLoading(false);
        return;
      } catch (e) {
        console.error('Error parsing local user:', e);
      }
    }

    // 2. Listen to real Firebase auth if no local bypass session is active
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-white relative overflow-hidden">
        {/* Animated background blobs */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-indigo-50 rounded-full blur-[80px] animate-pulse opacity-50" />
        
        <div className="relative z-10 flex flex-col items-center">
          <div className="relative mb-8 flex items-center justify-center">
            {/* Elegant outer circular loading ring */}
            <div className="absolute w-24 h-24 border-2 border-indigo-100 rounded-full" />
            <div className="absolute w-24 h-24 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <TruelineLogo showText={false} iconSize={48} />
          </div>
          <div className="space-y-3 text-center">
            <h2 className="text-xl font-black tracking-tight text-slate-900 uppercase">TRUELINE SOLUTION</h2>
            <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-[10px] animate-pulse">Initializing System</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <LoginPage />} />
        <Route path="/dashboard" element={user ? <Dashboard /> : <Navigate to="/login" />} />
        <Route path="/agents" element={user ? <Agents /> : <Navigate to="/login" />} />
        <Route path="/agents/new" element={user ? <AgentBuilder /> : <Navigate to="/login" />} />
        <Route path="/agents/:id" element={user ? <AgentBuilder /> : <Navigate to="/login" />} />
        <Route path="/campaigns" element={user ? <Campaigns /> : <Navigate to="/login" />} />
        <Route path="/aamantranam" element={user ? <Aamantranam /> : <Navigate to="/login" />} />
        <Route path="/chat" element={user ? <Chat /> : <Navigate to="/login" />} />
        <Route path="/chat/:id" element={user ? <Chat /> : <Navigate to="/login" />} />
        <Route path="/logs" element={user ? <CallLogs /> : <Navigate to="/login" />} />
        <Route path="/settings" element={user ? <Settings /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to={user ? "/dashboard" : "/"} replace />} />
      </Routes>
      <Toaster />
    </Router>
  );
}
