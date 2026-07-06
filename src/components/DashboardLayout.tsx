import { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  PlusCircle, 
  History, 
  Settings, 
  LogOut, 
  Phone, 
  Menu, 
  X,
  User,
  Zap,
  MessageSquare,
  Users,
  Send,
  PhoneCall,
  BarChart3,
  Globe,
  MoreVertical,
  PartyPopper
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import { TruelineLogo } from './TruelineLogo';
import { toast } from 'sonner';

interface DashboardLayoutProps {
  children: ReactNode;
  fullWidth?: boolean;
}

export default function DashboardLayout({ children, fullWidth = false }: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const user = auth.currentUser || (localStorage.getItem('demo_user') ? JSON.parse(localStorage.getItem('demo_user')!) : null);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    localStorage.removeItem('demo_user');
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Firebase signout error:', e);
    }
    navigate('/');
  };

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { name: 'Assistants', icon: Users, path: '/agents' },
    { name: 'Live Calls', icon: Phone, path: '/chat' },
    { name: 'Campaigns', icon: Send, path: '/campaigns' },
    { name: 'Invitation Call', icon: PartyPopper, path: '/aamantranam' },
    { name: 'Call Logs', icon: History, path: '/logs' },
    { name: 'Analytics', icon: BarChart3, path: '/analytics', premium: true },
    { name: 'Contacts', icon: User, path: '/contacts', premium: true },
    { name: 'Integrations', icon: Globe, path: '/integrations', premium: true },
    { name: 'Settings', icon: Settings, path: '/settings' },
  ];

  return (
    <div className="min-h-screen bg-[#030303] text-slate-100 flex">
      {/* Sidebar for Desktop */}
      <aside className="hidden lg:flex flex-col w-72 border-r border-white/10 bg-[#060606] sticky top-0 h-screen select-none shrink-0">
        <div className="p-8 pb-4">
          <TruelineLogo onClick={() => navigate('/dashboard')} className="cursor-pointer" />
        </div>

        <nav className="flex-1 px-4 space-y-1.5 mt-4 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const content = (
              <>
                {isActive && (
                  <motion.div 
                    layoutId="activeIndicator"
                    className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500 rounded-r-md"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <item.icon className={cn("w-5 h-5 transition-transform duration-300 group-hover:scale-110 shrink-0", isActive ? "text-white" : "text-slate-500 group-hover:text-indigo-600")} />
                <span className="truncate">{item.name}</span>
              </>
            );

            if (item.premium) {
              return (
                <button
                  key={item.path}
                  onClick={() => toast.info(`${item.name} is a Premium Feature!`, { description: "Upgrade your plan to access premium analytics and contact lists." })}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold text-slate-500 hover:bg-slate-50 hover:text-indigo-600 hover:translate-x-1 transition-all duration-300 group relative overflow-hidden"
                >
                  <item.icon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 text-slate-500 group-hover:text-indigo-600 shrink-0" />
                  <span className="truncate">{item.name}</span>
                </button>
              );
            }

            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all duration-300 group relative overflow-hidden",
                  isActive 
                    ? "bg-linear-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-500/15 translate-x-1" 
                    : "text-slate-500 hover:bg-slate-50 hover:text-indigo-600 hover:translate-x-1"
                )}
              >
                {content}
              </Link>
            );
          })}
        </nav>

        {/* Premium Plan Box */}
        <div className="px-4 py-2">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 shadow-sm shadow-black/30">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
                <span className="text-[11px] font-black text-slate-100 uppercase tracking-wider">Premium Plan</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-400/20 text-[9px] font-bold uppercase tracking-wider scale-90">Active</span>
            </div>
            <div className="space-y-1 mb-3.5">
              <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Credits Used</span>
                <span className="text-indigo-300 font-extrabold">2,450 / 10,000</span>
              </div>
              <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                <div className="bg-indigo-500 h-full rounded-full" style={{ width: '24.5%' }} />
              </div>
            </div>
            <Button 
              onClick={() => toast.success("Plan details requested!", { description: "You are currently on the Premium tier." })}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[10px] uppercase tracking-widest h-9 rounded-xl shadow-sm transition-all"
            >
              Upgrade Plan
            </Button>
          </div>
        </div>

        {/* User Card */}
        <div className="p-4 border-t border-white/10 flex items-center justify-between bg-[#060606] shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <Avatar className="w-9 h-9 border border-indigo-100 shadow-sm">
              <AvatarImage src={user?.photoURL || ''} />
              <AvatarFallback className="bg-indigo-600 text-white font-bold text-xs">
                {(user?.displayName || user?.email)?.[0] || 'D'}
              </AvatarFallback>
            </Avatar>
            <div className="overflow-hidden text-left">
              <p className="text-xs font-black text-slate-900 truncate leading-none mb-0.5">{user?.displayName || 'Demo User'}</p>
              <p className="text-[10px] font-medium text-slate-400 truncate leading-none">{user?.email || 'demo@truelinesolution.com'}</p>
            </div>
          </div>
          <button 
            onClick={() => toast.info("Profile settings requested...")}
            className="p-1 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>

        {/* Sign Out Row */}
        <div className="px-4 pb-4 bg-[#060606] shrink-0">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-rose-500 hover:bg-rose-50 hover:text-rose-600 rounded-xl transition-colors text-left"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 w-full z-40 bg-black/80 backdrop-blur-md border-b border-white/10 px-6 h-16 flex items-center justify-between">
        <TruelineLogo onClick={() => navigate('/dashboard')} className="cursor-pointer" iconSize={32} />
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setIsSidebarOpen(true)}
          className="rounded-xl hover:bg-slate-50"
        >
          <Menu className="w-6 h-6 text-foreground" />
        </Button>
      </div>

      {/* Mobile Sidebar Overlay */}
      <motion.div 
        initial={false}
        animate={{ 
          opacity: isSidebarOpen ? 1 : 0,
          pointerEvents: isSidebarOpen ? 'auto' : 'none'
        }}
        className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" 
        onClick={() => setIsSidebarOpen(false)} 
      />
      
      <motion.aside
        initial={{ x: '-100%' }}
        animate={{ x: isSidebarOpen ? 0 : '-100%' }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className="lg:hidden fixed inset-y-0 left-0 z-60 w-full max-w-70 bg-[#060606] border-r border-white/10 shadow-2xl flex flex-col"
      >
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <TruelineLogo onClick={() => { navigate('/dashboard'); setIsSidebarOpen(false); }} className="cursor-pointer" iconSize={32} />
          <Button variant="ghost" size="icon" className="rounded-xl hover:bg-slate-50" onClick={() => setIsSidebarOpen(false)}>
            <X className="w-6 h-6 text-slate-500" />
          </Button>
        </div>
        
        <nav className="flex-1 p-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            
            if (item.premium) {
              return (
                <button
                  key={item.path}
                  onClick={() => {
                    setIsSidebarOpen(false);
                    toast.info(`${item.name} is a Premium Feature!`);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold text-slate-500 hover:bg-slate-50 hover:text-indigo-600 transition-colors"
                >
                  <item.icon className="w-5 h-5 text-slate-500" />
                  {item.name}
                </button>
              );
            }

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3.5 rounded-2xl text-xs font-bold transition-all duration-200",
                  isActive
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                    : "text-slate-500 hover:bg-slate-50 hover:text-indigo-600"
                )}
              >
                <item.icon className={cn("w-5 h-5", isActive ? "text-white" : "text-slate-500")} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-6 border-t border-white/10 bg-black/40">
          <div className="flex items-center gap-3 mb-6 bg-white p-3 rounded-2xl shadow-sm border border-slate-100">
            <Avatar className="w-10 h-10 border border-indigo-100 shadow-sm">
              <AvatarImage src={user?.photoURL || ''} />
              <AvatarFallback className="bg-indigo-600 text-white font-bold text-xs">
                {(user?.displayName || user?.email)?.[0] || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="overflow-hidden">
              <p className="text-xs font-black text-slate-900 truncate leading-none mb-1">{user?.displayName || 'User'}</p>
              <p className="text-[10px] font-semibold text-slate-400 truncate leading-none">{user?.email}</p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="w-full h-11 rounded-xl border-slate-200 text-rose-500 font-bold gap-2 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className={cn(
        "flex-1 lg:pt-0 pt-16 flex flex-col min-w-0",
        fullWidth ? "h-screen overflow-hidden" : "overflow-y-auto"
      )}>
        <div className={cn(
          "flex-1 flex flex-col min-w-0",
          fullWidth ? "w-full p-4 md:p-6 h-full" : "max-w-7xl mx-auto w-full p-4 md:p-10"
        )}>
          {children}
        </div>
      </main>
    </div>
  );
}
