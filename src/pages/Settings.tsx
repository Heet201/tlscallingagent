import { useState, useEffect } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { auth } from '../lib/firebase';
import { User, Bell, Shield, CreditCard, Globe } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function Settings() {
  const user = auth.currentUser || (localStorage.getItem('demo_user') ? JSON.parse(localStorage.getItem('demo_user')!) : null);
  const [twilioConfig, setTwilioConfig] = useState<{accountSid: string; authToken: string; phoneNumber: string} | null>(null);
  const [showTwilioForm, setShowTwilioForm] = useState(false);
  const [accountSid, setAccountSid] = useState('');
  const [authToken, setAuthToken] = useState('');
  const [twilioPhoneNumber, setTwilioPhoneNumber] = useState('');

  const [geminiKey, setGeminiKey] = useState('');
  const [showGeminiForm, setShowGeminiForm] = useState(false);
  const [hasGeminiKey, setHasGeminiKey] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('twilio_config');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setTwilioConfig(parsed);
        setAccountSid(parsed.accountSid || '');
        setAuthToken(parsed.authToken || '');
        setTwilioPhoneNumber(parsed.phoneNumber || '');
      } catch (e) {
        console.error(e);
      }
    }

    const savedKey = localStorage.getItem('gemini_api_key') || (process.env as any).GEMINI_API_KEY;
    const isSet = !!savedKey && savedKey !== "YOUR_GEMINI_API_KEY_HERE" && !savedKey.startsWith("YOUR_");
    setHasGeminiKey(isSet);
    if (isSet && savedKey) {
      setGeminiKey(savedKey);
    }
  }, []);

  const handleSaveTwilio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountSid.trim() || !authToken.trim() || !twilioPhoneNumber.trim()) {
      toast.error('All Twilio fields are required');
      return;
    }
    const config = { accountSid, authToken, phoneNumber: twilioPhoneNumber };
    localStorage.setItem('twilio_config', JSON.stringify(config));
    setTwilioConfig(config);
    setShowTwilioForm(false);
    toast.success('Twilio account connected successfully!');
  };

  const handleDisconnectTwilio = () => {
    localStorage.removeItem('twilio_config');
    setTwilioConfig(null);
    setAccountSid('');
    setAuthToken('');
    setTwilioPhoneNumber('');
    toast.success('Twilio account disconnected.');
  };

  const handleSaveGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!geminiKey.trim()) {
      toast.error('Gemini API Key is required');
      return;
    }
    
    try {
      const response = await fetch('/api/save-gemini-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: geminiKey }),
      });
      const data = await response.json();
      if (data.success) {
        localStorage.setItem('gemini_api_key', geminiKey);
        setHasGeminiKey(true);
        setShowGeminiForm(false);
        toast.success('Gemini API Key connected successfully!');
      } else {
        toast.error(data.error || 'Failed to save Gemini API key');
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error. Failed to save key.');
    }
  };

  const handleDisconnectGemini = async () => {
    try {
      const response = await fetch('/api/save-gemini-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: 'YOUR_GEMINI_API_KEY_HERE' }),
      });
      localStorage.removeItem('gemini_api_key');
      setGeminiKey('');
      setHasGeminiKey(false);
      toast.success('Gemini API Key disconnected.');
    } catch (err) {
      console.error(err);
      toast.error('Failed to disconnect key.');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-10">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground">Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your account and platform preferences.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="bg-card border-border shadow-sm rounded-2xl border">
              <CardHeader className="bg-secondary/20 border-b border-border">
                <CardTitle className="text-lg font-bold text-foreground">Profile Information</CardTitle>
                <CardDescription className="text-muted-foreground">Update your personal details and how others see you.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-8 p-6">
                <div className="flex items-center gap-6">
                  <Avatar className="w-24 h-24 border-4 border-secondary shadow-xl">
                    <AvatarImage src={user?.photoURL || ''} />
                    <AvatarFallback className="bg-secondary text-3xl">
                      <User className="w-12 h-12 text-muted-foreground/30" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="space-y-3">
                    <Button variant="outline" className="border-border hover:bg-secondary/40 text-foreground rounded-xl font-bold">Change Avatar</Button>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">JPG, GIF or PNG. Max size of 800K</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Full Name</Label>
                    <Input id="name" defaultValue={user?.displayName || ''} className="bg-secondary/40 border-border h-12 rounded-xl text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Email Address</Label>
                    <Input id="email" defaultValue={user?.email || ''} readOnly className="bg-secondary/20 border-border h-12 rounded-xl opacity-50 cursor-not-allowed text-muted-foreground" />
                  </div>
                </div>

                <Button className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 px-8 h-12 rounded-xl font-bold">Save Changes</Button>
              </CardContent>
            </Card>

            <Card className="bg-card border-border shadow-sm rounded-2xl border">
              <CardHeader className="bg-secondary/20 border-b border-border">
                <CardTitle className="text-lg font-bold text-foreground">API Configuration</CardTitle>
                <CardDescription className="text-muted-foreground">Connect external services and manage API keys.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 p-6">
                <div className="p-6 rounded-2xl bg-secondary/40 border border-border flex flex-col gap-4 group hover:border-indigo-500/30 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-indigo-950/40 rounded-xl flex items-center justify-center group-hover:bg-indigo-900/40 transition-colors border border-indigo-900/30">
                        <Globe className="w-6 h-6 text-indigo-400" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-foreground">Twilio Integration</p>
                        <p className="text-xs text-muted-foreground font-medium">Connect your Twilio account for real phone calls.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {twilioConfig ? (
                        <Badge className="bg-emerald-950/40 text-emerald-400 border-emerald-900/50 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm">
                          Connected
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-950/40 text-amber-400 border-amber-900/50 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm">
                          Not Setup
                        </Badge>
                      )}
                      <Button 
                        onClick={() => setShowTwilioForm(!showTwilioForm)}
                        variant="outline" 
                        className="border-border hover:bg-secondary/40 text-foreground rounded-xl font-bold h-9 px-4 text-xs"
                      >
                        {showTwilioForm ? 'Cancel' : twilioConfig ? 'Edit' : 'Connect'}
                      </Button>
                    </div>
                  </div>

                  {twilioConfig && !showTwilioForm && (
                    <div className="bg-secondary/20 border border-border rounded-xl p-4 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground font-bold uppercase tracking-wider">Account SID:</span>
                        <span className="text-foreground font-mono font-medium">{twilioConfig.accountSid.slice(0, 8)}...{twilioConfig.accountSid.slice(-4)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground font-bold uppercase tracking-wider">Twilio Phone:</span>
                        <span className="text-foreground font-mono font-medium">{twilioConfig.phoneNumber}</span>
                      </div>
                      <div className="pt-2 flex justify-end">
                        <Button
                          onClick={handleDisconnectTwilio}
                          variant="ghost"
                          className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 h-8 px-3 rounded-lg text-xs font-bold"
                        >
                          Disconnect
                        </Button>
                      </div>
                    </div>
                  )}

                  {showTwilioForm && (
                    <form onSubmit={handleSaveTwilio} className="border-t border-border pt-4 space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="sid" className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Account SID</Label>
                        <Input 
                          id="sid" 
                          placeholder="AC..." 
                          value={accountSid} 
                          onChange={(e) => setAccountSid(e.target.value)} 
                          className="bg-secondary/20 border-border h-10 rounded-xl text-foreground font-mono text-xs" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="token" className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Auth Token</Label>
                        <Input 
                          id="token" 
                          type="password" 
                          placeholder="Your Twilio Auth Token" 
                          value={authToken} 
                          onChange={(e) => setAuthToken(e.target.value)} 
                          className="bg-secondary/20 border-border h-10 rounded-xl text-foreground text-xs" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="tw-phone" className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Twilio Phone Number</Label>
                        <Input 
                          id="tw-phone" 
                          placeholder="+1555..." 
                          value={twilioPhoneNumber} 
                          onChange={(e) => setTwilioPhoneNumber(e.target.value)} 
                          className="bg-secondary/20 border-border h-10 rounded-xl text-foreground font-mono text-xs" 
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <Button 
                          type="submit" 
                          className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-md rounded-lg font-bold text-xs h-9 px-4"
                        >
                          Save Credentials
                        </Button>
                      </div>
                    </form>
                  )}
                </div>

                <div className="p-6 rounded-2xl bg-secondary/40 border border-border flex flex-col gap-4 group hover:border-emerald-500/30 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-emerald-950/40 rounded-xl flex items-center justify-center group-hover:bg-emerald-900/40 transition-colors border border-emerald-900/30">
                        <Shield className="w-6 h-6 text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-foreground">Gemini API Key</p>
                        <p className="text-xs text-muted-foreground font-medium">Connect your Google Gemini API Key for AI responses.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasGeminiKey ? (
                        <Badge className="bg-emerald-950/40 text-emerald-400 border-emerald-900/50 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm">
                          Connected
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-950/40 text-amber-400 border-amber-900/50 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm">
                          Not Setup
                        </Badge>
                      )}
                      <Button 
                        onClick={() => setShowGeminiForm(!showGeminiForm)}
                        variant="outline" 
                        className="border-border hover:bg-secondary/40 text-foreground rounded-xl font-bold h-9 px-4 text-xs"
                      >
                        {showGeminiForm ? 'Cancel' : hasGeminiKey ? 'Edit' : 'Connect'}
                      </Button>
                    </div>
                  </div>

                  {hasGeminiKey && !showGeminiForm && (
                    <div className="bg-secondary/20 border border-border rounded-xl p-4 space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground font-bold uppercase tracking-wider">API Key:</span>
                        <span className="text-foreground font-mono font-medium">
                          {geminiKey.slice(0, 6)}...{geminiKey.slice(-4)}
                        </span>
                      </div>
                      <div className="pt-2 flex justify-end">
                        <Button
                          onClick={handleDisconnectGemini}
                          variant="ghost"
                          className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 h-8 px-3 rounded-lg text-xs font-bold"
                        >
                          Disconnect
                        </Button>
                      </div>
                    </div>
                  )}

                  {showGeminiForm && (
                    <form onSubmit={handleSaveGemini} className="border-t border-border pt-4 space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="gemini-key-input" className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Gemini API Key</Label>
                        <Input 
                          id="gemini-key-input" 
                          type="password"
                          placeholder="AIzaSy..." 
                          value={geminiKey} 
                          onChange={(e) => setGeminiKey(e.target.value)} 
                          className="bg-secondary/20 border-border h-10 rounded-xl text-foreground font-mono text-xs" 
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <Button 
                          type="submit" 
                          className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-md rounded-lg font-bold text-xs h-9 px-4"
                        >
                          Save Key
                        </Button>
                      </div>
                    </form>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="bg-card border-border shadow-sm rounded-2xl border">
              <CardHeader className="bg-secondary/20 border-b border-border">
                <CardTitle className="text-lg font-bold text-foreground">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-6">
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-secondary rounded-xl font-bold text-foreground">
                  <Bell className="w-4 h-4" /> Notifications
                </Button>
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-secondary rounded-xl font-bold text-foreground">
                  <Shield className="w-4 h-4" /> Security
                </Button>
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-secondary rounded-xl font-bold text-foreground">
                  <CreditCard className="w-4 h-4" /> Billing & Plans
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
