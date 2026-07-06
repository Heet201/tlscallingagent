import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot } from '../lib/db';
import { db, auth } from '../lib/firebase';
import DashboardLayout from '../components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Phone, Calendar, CheckCircle2, XCircle, Loader2, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Campaign } from '../types';
import { motion } from 'motion/react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser || (localStorage.getItem('demo_user') ? JSON.parse(localStorage.getItem('demo_user')!) : null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'campaigns'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setCampaigns(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Campaign)));
      setLoading(false);
    }, (error) => {
      console.error('Error fetching campaigns:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  return (
    <DashboardLayout>
      <div className="space-y-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Campaigns</h1>
            <p className="text-xs text-slate-400 mt-1 font-bold uppercase tracking-wider">Monitor and manage your bulk calling campaigns.</p>
          </div>
          <Button 
            onClick={() => navigate('/agents/new')}
            className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/15 h-11 px-6 rounded-xl font-bold gap-2 text-xs uppercase tracking-wider"
          >
            <Plus className="w-4 h-4" /> New Campaign
          </Button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
            <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Loading campaigns...</p>
          </div>
        ) : campaigns.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {campaigns.map((campaign, i) => (
              <motion.div
                key={campaign.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="bg-white border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] rounded-3xl overflow-hidden hover:border-indigo-500/30 transition-all duration-300 group border">
                  <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center shadow-sm border border-slate-100">
                        <Phone className="w-5 h-5 text-indigo-500" />
                      </div>
                      <Badge className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                        campaign.status === 'completed' 
                          ? "bg-emerald-50 text-emerald-600 border-emerald-100/50" 
                          : "bg-indigo-50 text-indigo-600 border-indigo-100/50"
                      )}>
                        {campaign.status}
                      </Badge>
                    </div>
                    <CardTitle className="text-base font-black text-slate-800 group-hover:text-indigo-600 transition-colors">{campaign.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-2 text-slate-400">
                      <Calendar className="w-3.5 h-3.5" />
                      <span className="text-[9px] font-black uppercase tracking-widest">{new Date(campaign.createdAt).toLocaleDateString()}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6">
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black mb-1">
                        <span className="text-slate-400 uppercase tracking-widest">Progress</span>
                        <span className="text-indigo-600">{Math.round((campaign.completedCalls / campaign.totalNumbers) * 100)}%</span>
                      </div>
                      <Progress value={(campaign.completedCalls / campaign.totalNumbers) * 100} className="h-2 bg-slate-100" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <div className="flex items-center gap-2 mb-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Success</span>
                        </div>
                        <p className="text-xl font-black text-slate-800">{campaign.completedCalls}</p>
                      </div>
                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <div className="flex items-center gap-2 mb-1">
                          <XCircle className="w-3.5 h-3.5 text-rose-500" />
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Failed</span>
                        </div>
                        <p className="text-xl font-black text-slate-800">{campaign.failedCalls}</p>
                      </div>
                    </div>

                    <Button variant="outline" className="w-full rounded-xl border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-50">
                      View Detailed Logs
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.02)] rounded-3xl p-16 text-center border">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Phone className="w-10 h-10 text-slate-300" />
            </div>
            <h2 className="text-xl font-black text-slate-800 mb-2">No Campaigns Yet</h2>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mb-8 font-bold uppercase tracking-wider">
              Start your first bulk calling campaign by creating an AI agent and providing a list of numbers.
            </p>
            <Button 
              onClick={() => navigate('/agents/new')}
              className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/15 h-12 px-8 rounded-xl font-black text-xs uppercase tracking-widest"
            >
              Create Your First Agent
            </Button>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="bg-white border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] rounded-3xl border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-black text-slate-800 uppercase tracking-widest">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Campaign Success Tips
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-500 space-y-3 font-semibold">
              <p>• Keep your advertisement prompt concise and engaging.</p>
              <p>• Use a friendly personality to increase customer retention.</p>
              <p>• Ensure your Twilio account has enough balance for high-volume calls.</p>
              <p>• Respect DND (Do Not Disturb) lists to avoid account suspension.</p>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] rounded-3xl border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-black text-slate-800 uppercase tracking-widest">
                <XCircle className="w-4 h-4 text-rose-500" />
                Common Failures
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-500 space-y-3 font-semibold">
              <p>• Invalid phone number formats (always use E.164 format: +91...).</p>
              <p>• Twilio trial account restrictions (must verify numbers first).</p>
              <p>• Concurrent call limits on your Twilio sub-account.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
