import { useMemo, useRef, useState } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { AlertTriangle, Download, FileAudio, Loader2, Pause, Play, RefreshCw, Smartphone, Trash2, Upload, XCircle } from 'lucide-react';

type InvitationLog = {
  phoneNumber: string;
  status: 'Pending' | 'Running' | 'Answered' | 'Busy' | 'Failed' | 'No Answer' | 'Completed';
  duration: string;
  dateTime: string;
};

type CampaignProgress = {
  campaignId: string;
  status: 'idle' | 'running' | 'paused' | 'stopped' | 'completed';
  total: number;
  completed: number;
  failed: number;
  running?: string;
};

const parseNumbers = (value: string) => {
  const seen = new Set<string>();
  return value
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((item) => {
      const normalized = item.replace(/[^\d+]/g, '');
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
};

export default function Aamantranam() {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [uploadedAudioUrl, setUploadedAudioUrl] = useState('');
  const [numbersText, setNumbersText] = useState('');
  const [progress, setProgress] = useState<CampaignProgress>({
    campaignId: '',
    status: 'idle',
    total: 0,
    completed: 0,
    failed: 0,
  });
  const [logs, setLogs] = useState<InvitationLog[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isAndroidCalling, setIsAndroidCalling] = useState(false);
  const [androidDelay, setAndroidDelay] = useState(8);
  const [androidDevice, setAndroidDevice] = useState('');
  const [androidProgress, setAndroidProgress] = useState({ total: 0, completed: 0, failed: 0 });
  const pollRef = useRef<number | null>(null);

  const phoneNumbers = useMemo(() => parseNumbers(numbersText), [numbersText]);
  const pending = Math.max(progress.total - progress.completed - progress.failed - (progress.running ? 1 : 0), 0);
  const percent = progress.total ? Math.round(((progress.completed + progress.failed) / progress.total) * 100) : 0;
  const estimatedMinutes = pending > 0 ? Math.ceil((pending * 75) / 60) : 0;
  const fieldClass = "bg-white text-slate-900 border-slate-300 placeholder:text-slate-400 focus-visible:ring-indigo-500";
  const fileClass = "bg-white text-slate-900 border-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1 file:text-xs file:font-bold file:text-indigo-700";

  const handleAudio = async (file?: File) => {
    if (!file) return;
    if (!['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/wave'].includes(file.type) && !/\.(mp3|wav)$/i.test(file.name)) {
      toast.error('Please upload an MP3 or WAV file.');
      return;
    }

    setAudioFile(file);
    setAudioUrl(URL.createObjectURL(file));
    setUploadedAudioUrl('');
    setIsUploading(true);

    try {
      const response = await fetch(`/api/invitation/audio?filename=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
        body: file,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Audio upload failed');
      setUploadedAudioUrl(data.audioUrl);
      toast.success('Invitation audio uploaded.');
    } catch (error: any) {
      toast.error(error.message || 'Audio upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCsv = async (file?: File) => {
    if (!file) return;
    const text = await file.text();
    setNumbersText((current) => [current, text].filter(Boolean).join('\n'));
    toast.success('CSV numbers imported.');
  };

  const pollCampaign = (campaignId: string) => {
    if (pollRef.current) window.clearInterval(pollRef.current);
    pollRef.current = window.setInterval(async () => {
      const response = await fetch(`/api/invitation/campaigns/${campaignId}`);
      const data = await response.json();
      if (!response.ok) return;
      setProgress(data.progress);
      setLogs(data.logs);
      if (['completed', 'stopped'].includes(data.progress.status) && pollRef.current) {
        window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
    }, 2500);
  };

  const startCalling = async () => {
    await startCallingFor(phoneNumbers);
  };

  const startCallingFor = async (numbersToCall: string[]) => {
    if (!uploadedAudioUrl) {
      toast.error('Upload invitation audio first.');
      return;
    }
    if (!numbersToCall.length) {
      toast.error('Enter or upload at least one phone number.');
      return;
    }

    setIsStarting(true);
    try {
      const savedConfig = localStorage.getItem('twilio_config');
      const response = await fetch('/api/invitation/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioUrl: uploadedAudioUrl,
          phoneNumbers: numbersToCall,
          twilioCredentials: savedConfig ? JSON.parse(savedConfig) : null,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to start invitation calls');
      setProgress(data.progress);
      setLogs(data.logs);
      pollCampaign(data.progress.campaignId);
      toast.success('Invitation calling started.');
    } catch (error: any) {
      toast.error(error.message || 'Failed to start invitation calls.');
    } finally {
      setIsStarting(false);
    }
  };

  const retryFailed = () => {
    const failedNumbers = logs
      .filter((log) => ['Busy', 'Failed', 'No Answer'].includes(log.status))
      .map((log) => log.phoneNumber);
    startCallingFor(failedNumbers);
  };

  const startAndroidUsbDialing = async () => {
    if (!phoneNumbers.length) {
      toast.error('Enter or upload at least one phone number.');
      return;
    }

    setIsAndroidCalling(true);
    setAndroidProgress({ total: phoneNumbers.length, completed: 0, failed: 0 });

    try {
      const response = await fetch('/api/android-bulk-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumbers,
          delaySeconds: androidDelay,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Android USB dialing failed');

      const completed = data.results.filter((result: any) => result.success).length;
      const failed = data.results.length - completed;
      setAndroidDevice(data.device || '');
      setAndroidProgress({ total: data.results.length, completed, failed });
      toast.success(`Android USB dialing issued: ${completed} numbers.`);
    } catch (error: any) {
      toast.error(error.message || 'Android USB dialing failed.');
    } finally {
      setIsAndroidCalling(false);
    }
  };

  const updateCampaign = async (action: 'pause' | 'resume' | 'stop') => {
    if (!progress.campaignId) return;
    const response = await fetch(`/api/invitation/campaigns/${progress.campaignId}/${action}`, { method: 'POST' });
    const data = await response.json();
    if (!response.ok) {
      toast.error(data.error || `Failed to ${action} campaign.`);
      return;
    }
    setProgress(data.progress);
    setLogs(data.logs);
    if (action === 'resume') pollCampaign(progress.campaignId);
  };

  const exportCsv = () => {
    const header = ['Phone Number', 'Status', 'Duration', 'Date & Time'];
    const rows = logs.map((log) => [log.phoneNumber, log.status, log.duration, log.dateTime]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `aamantranam-call-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <Badge className="bg-indigo-50 text-indigo-600 border-indigo-100 rounded-full mb-3">Invitation Call</Badge>
            <h1 className="text-3xl font-black text-white tracking-tight">Aamantranam</h1>
            <p className="text-xs text-slate-300 mt-1 font-bold uppercase tracking-wider">Bulk wedding invitation calls with uploaded audio playback only.</p>
          </div>
          <Badge className="bg-emerald-50 text-emerald-600 border-emerald-100 rounded-full px-4 py-2 uppercase">{progress.status}</Badge>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
          <div className="xl:col-span-2 space-y-6">
            <Card className="bg-white border-slate-100 rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
              <CardHeader>
                <CardTitle className="text-base font-black text-slate-900 flex items-center gap-2"><FileAudio className="w-5 h-5 text-indigo-600" /> Invitation Audio</CardTitle>
                <CardDescription>Upload one Gujarati invitation audio file.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" className={fileClass} onChange={(event) => handleAudio(event.target.files?.[0])} />
                {audioFile && (
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-bold text-slate-800 truncate">{audioFile.name}</p>
                      <Button size="icon" variant="ghost" className="text-rose-500" onClick={() => { setAudioFile(null); setAudioUrl(''); setUploadedAudioUrl(''); }}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <audio src={audioUrl} controls className="w-full" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{isUploading ? 'Uploading...' : uploadedAudioUrl ? 'Ready for calls' : 'Upload pending'}</p>
                  </div>
                )}
                <Button variant="outline" className="w-full rounded-xl gap-2" onClick={() => document.querySelector<HTMLInputElement>('input[type=file]')?.click()}>
                  <Upload className="w-4 h-4" /> {audioFile ? 'Replace Audio' : 'Upload Audio'}
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-100 rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
              <CardHeader>
                <CardTitle className="text-base font-black text-slate-900">Phone Numbers</CardTitle>
                <CardDescription>Paste numbers manually or upload a CSV file.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-widest text-slate-700">Manual Input</Label>
                  <Textarea
                    rows={8}
                    value={numbersText}
                    onChange={(event) => setNumbersText(event.target.value)}
                    placeholder={'9876543210\n9988776655\n9123456789'}
                    className={`font-mono text-sm leading-6 ${fieldClass}`}
                  />
                </div>
                <Input type="file" accept=".csv,text/csv" className={fileClass} onChange={(event) => handleCsv(event.target.files?.[0])} />
                <div className="flex items-center justify-between rounded-2xl bg-slate-50 border border-slate-100 p-4">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400">Total Phone Numbers</span>
                  <span className="text-2xl font-black text-slate-900">{phoneNumbers.length}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="xl:col-span-3 space-y-6">
            <Card className="bg-white border-slate-100 rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
              <CardHeader>
                <CardTitle className="text-base font-black text-slate-900">Calling Controls</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <Button onClick={startCalling} disabled={isStarting || isUploading || progress.status === 'running'} className="h-12 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white gap-2"><Play className="w-4 h-4" /> Start</Button>
                <Button onClick={() => updateCampaign('pause')} disabled={progress.status !== 'running'} variant="outline" className="h-12 rounded-xl gap-2"><Pause className="w-4 h-4" /> Pause</Button>
                <Button onClick={() => updateCampaign('resume')} disabled={progress.status !== 'paused'} variant="outline" className="h-12 rounded-xl gap-2"><RefreshCw className="w-4 h-4" /> Resume</Button>
                <Button onClick={() => updateCampaign('stop')} disabled={!progress.campaignId || ['completed', 'stopped'].includes(progress.status)} variant="outline" className="h-12 rounded-xl text-rose-600 gap-2"><XCircle className="w-4 h-4" /> Stop</Button>
                <Button onClick={retryFailed} disabled={progress.status === 'running' || !logs.some((log) => ['Busy', 'Failed', 'No Answer'].includes(log.status))} variant="outline" className="h-12 rounded-xl gap-2"><RefreshCw className="w-4 h-4" /> Retry Failed</Button>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-100 rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
              <CardHeader>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <CardTitle className="text-base font-black text-slate-900 flex items-center gap-2">
                      <Smartphone className="w-5 h-5 text-emerald-600" /> Android USB Calling
                    </CardTitle>
                    <CardDescription>Use USB debugging to dial numbers from a connected Android phone.</CardDescription>
                  </div>
                  <Badge className="bg-emerald-50 text-emerald-600 border-emerald-100 rounded-full">USB Debugging</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 flex gap-3">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-black uppercase tracking-widest">Important</p>
                    <p className="text-sm font-semibold leading-relaxed">
                      USB mode normal mobile call dial karega. Android ADB se uploaded audio ko cellular call ke andar inject/play karna possible nahi hai. Audio playback ke liye Twilio/SIP/GSM gateway route use karein.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_180px] gap-4">
                  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Numbers From Phone Numbers Section</p>
                    <p className="text-3xl font-black text-slate-900 mt-2">{phoneNumbers.length}</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="android-delay" className="text-xs font-black uppercase tracking-widest text-slate-700">Delay Between Calls</Label>
                    <Input
                      id="android-delay"
                      type="number"
                      min="0"
                      max="120"
                      value={androidDelay}
                      onChange={(event) => setAndroidDelay(Number(event.target.value))}
                      className={fieldClass}
                    />
                  </div>
                </div>

                {(isAndroidCalling || androidProgress.total > 0) && (
                  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-black text-slate-900">{isAndroidCalling ? 'Android dialing running...' : 'Android dialing result'}</p>
                      <p className="text-xs font-black text-slate-400">
                        {androidProgress.total ? Math.round(((androidProgress.completed + androidProgress.failed) / androidProgress.total) * 100) : 0}%
                      </p>
                    </div>
                    <Progress value={androidProgress.total ? ((androidProgress.completed + androidProgress.failed) / androidProgress.total) * 100 : 0} className="h-2 bg-slate-100" />
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-white p-3 rounded-xl border border-slate-100 text-center">
                        <p className="text-[10px] font-black text-slate-400 uppercase">Total</p>
                        <p className="text-lg font-black text-slate-900">{androidProgress.total}</p>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-slate-100 text-center">
                        <p className="text-[10px] font-black text-emerald-600 uppercase">Issued</p>
                        <p className="text-lg font-black text-emerald-600">{androidProgress.completed}</p>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-slate-100 text-center">
                        <p className="text-[10px] font-black text-rose-600 uppercase">Failed</p>
                        <p className="text-lg font-black text-rose-600">{androidProgress.failed}</p>
                      </div>
                    </div>
                    {androidDevice && (
                      <p className="text-xs font-mono text-slate-500 break-all">Device: {androidDevice}</p>
                    )}
                  </div>
                )}

                <Button
                  onClick={startAndroidUsbDialing}
                  disabled={isAndroidCalling}
                  className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black gap-2"
                >
                  {isAndroidCalling ? <Loader2 className="w-5 h-5 animate-spin" /> : <Smartphone className="w-5 h-5" />}
                  {isAndroidCalling ? 'Dialing From Android...' : 'Start Android USB Dialing'}
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-100 rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
              <CardHeader>
                <CardTitle className="text-base font-black text-slate-900">Audio Call Checklist</CardTitle>
                <CardDescription>Use this path when uploaded audio must play after the receiver answers.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm font-semibold text-slate-700">
                <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">1. Settings me Twilio credentials save karo.</div>
                <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">2. Public HTTPS APP_URL active rakho.</div>
                <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">3. Audio upload ke baad Ready for calls dikhe.</div>
                <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">4. Audio ke liye Start button use karo, USB button nahi.</div>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-100 rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
              <CardHeader>
                <CardTitle className="text-base font-black text-slate-900">Calling Progress</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    ['Total Numbers', progress.total || phoneNumbers.length],
                    ['Completed Calls', progress.completed],
                    ['Running Call', progress.running || '-'],
                    ['Pending Calls', progress.total ? pending : phoneNumbers.length],
                    ['Failed Calls', progress.failed],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-2xl bg-slate-50 border border-slate-100 p-4 min-h-24">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
                      <p className="mt-3 text-xl font-black text-slate-900 truncate">{value}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex justify-between text-xs font-black uppercase tracking-widest text-slate-400 mb-2">
                    <span>Progress</span>
                    <span>{percent}%</span>
                  </div>
                  <Progress value={percent} className="h-2 bg-slate-100" />
                </div>
                <p className="text-xs font-bold text-slate-500">Estimated Time Remaining: {estimatedMinutes ? `${estimatedMinutes} min` : 'Ready'}</p>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-100 rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-black text-slate-900">Call Logs</CardTitle>
                  <CardDescription>Answered, busy, failed, no answer and duration details.</CardDescription>
                </div>
                <Button variant="outline" className="rounded-xl gap-2" onClick={exportCsv} disabled={!logs.length}><Download className="w-4 h-4" /> Export CSV</Button>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto rounded-2xl border border-slate-100">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-[10px] uppercase tracking-widest text-slate-400">
                      <tr>
                        <th className="text-left p-4">Phone Number</th>
                        <th className="text-left p-4">Status</th>
                        <th className="text-left p-4">Duration</th>
                        <th className="text-left p-4">Date & Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.length ? logs.map((log) => (
                        <tr key={`${log.phoneNumber}-${log.dateTime}`} className="border-t border-slate-100">
                          <td className="p-4 font-bold text-slate-800">{log.phoneNumber}</td>
                          <td className="p-4"><Badge variant="outline" className="rounded-full">{log.status}</Badge></td>
                          <td className="p-4 text-slate-500">{log.duration}</td>
                          <td className="p-4 text-slate-500">{log.dateTime}</td>
                        </tr>
                      )) : (
                        <tr><td colSpan={4} className="p-10 text-center text-slate-400 font-bold">No invitation call logs yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
