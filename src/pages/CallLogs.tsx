import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot } from '../lib/db';
import { db, auth } from '../lib/firebase';
import DashboardLayout from '../components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Phone, 
  Search, 
  Filter, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Play, 
  Download,
  MoreVertical,
  Loader2,
  Calendar,
  Clock
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CallLog } from '../types';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';

export default function CallLogs() {
  const [logs, setLogs] = useState<CallLog[]>([]);
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser || (localStorage.getItem('demo_user') ? JSON.parse(localStorage.getItem('demo_user')!) : null);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'callLogs'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        startTime: doc.data().createdAt // Mapping for UI
      } as unknown as CallLog)));
      setLoading(false);
    }, (error) => {
      console.error('Error fetching logs:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  return (
    <DashboardLayout>
      <div className="space-y-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Call Logs</h1>
            <p className="text-xs text-slate-400 mt-1 font-bold uppercase tracking-wider">Review and analyze your agent's interactions.</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" className="border-slate-200 gap-2 h-11 px-5 rounded-xl font-bold text-xs uppercase tracking-wider text-slate-600 hover:bg-slate-50 shadow-sm">
              <Download className="w-4 h-4" /> Export Data
            </Button>
          </div>
        </div>

        <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.02)] rounded-3xl overflow-hidden border">
          <CardHeader className="p-8 border-b border-slate-100 bg-slate-50/50">
            <div className="flex flex-col md:flex-row gap-6">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input 
                  placeholder="Search by agent, phone number or transcription..." 
                  className="pl-11 bg-white border-slate-100 h-12 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 font-bold focus-visible:ring-indigo-500 focus-visible:border-indigo-500 shadow-sm"
                />
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="h-12 px-5 rounded-xl border-slate-200 font-bold text-xs text-slate-600 gap-2 hover:bg-slate-50 shadow-sm uppercase tracking-wider">
                  <Filter className="w-4 h-4" /> Advanced Filter
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="py-24 flex flex-col items-center justify-center space-y-4">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
                <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Loading analytics...</p>
              </div>
            ) : logs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-400 text-[9px] font-black uppercase tracking-widest">
                      <th className="px-8 py-4">Agent / Direction</th>
                      <th className="px-8 py-4">Timestamp</th>
                      <th className="px-8 py-4">Session Duration</th>
                      <th className="px-8 py-4">Final Status</th>
                      <th className="px-8 py-4 text-right">Playback</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {logs.map((log) => (
                      <motion.tr 
                        key={log.id} 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="hover:bg-slate-50/50 transition-colors group"
                      >
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center transition-colors border",
                              log.direction === 'inbound' ? 'bg-emerald-50 text-emerald-600 border-emerald-100/50' : 'bg-indigo-50 text-indigo-600 border-indigo-100/50'
                            )}>
                              {log.direction === 'inbound' ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                            </div>
                            <div>
                              <p className="font-bold text-sm text-slate-800">Voice Agent #1</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{log.direction}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-2.5 text-slate-700">
                            <Calendar className="w-4 h-4 text-slate-400" />
                            <span className="text-xs font-bold">{new Date(log.startTime).toLocaleDateString()}</span>
                            <span className="text-[10px] text-slate-400 font-bold">{new Date(log.startTime).toLocaleTimeString()}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-2.5 text-slate-700">
                            <Clock className="w-4 h-4 text-slate-400" />
                            <span className="text-xs font-bold">{log.duration ? `${Math.floor(log.duration / 60)}m ${log.duration % 60}s` : '--'}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <Badge 
                            variant="outline" 
                            className={cn(
                              "text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full",
                              log.status === 'completed' 
                                ? 'text-emerald-600 border-emerald-100 bg-emerald-50' 
                                : 'text-rose-600 border-rose-100 bg-rose-50'
                            )}
                          >
                            {log.status}
                          </Badge>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button size="icon" variant="ghost" className="h-9 w-9 text-indigo-500 hover:bg-slate-50 rounded-lg">
                              <Play className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-9 w-9 text-slate-400 hover:bg-slate-50 rounded-lg">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-24 text-center">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Phone className="w-10 h-10 text-slate-300" />
                </div>
                <h3 className="text-lg font-black text-slate-800 mb-2">No Call History</h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider max-w-sm mx-auto">
                  Once your agents start making or receiving calls, complete logs and transcripts will appear here.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
