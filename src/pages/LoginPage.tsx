import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'motion/react';
import { TruelineLogo } from '../components/TruelineLogo';
import { isDemoMode } from '../lib/db';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (isDemoMode) {
      // Skip Firebase auth redirect checks in demo mode to avoid API key errors
      return;
    }

    // Handle redirect result when user is redirected back from Google Sign-In
    const checkRedirectResult = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result?.user) {
          setLoading(true);
          await syncUserProfile(result.user);
          toast.success('Successfully signed in!');
          navigate('/dashboard');
        }
      } catch (error: any) {
        console.error('Redirect sign-in error:', error);
        let message = 'Failed to login via redirect';
        if (error.code === 'auth/unauthorized-domain') {
          const currentDomain = window.location.host;
          message = `Unauthorized Domain. Please check if "${currentDomain}" is added to Firebase Authorized Domains.`;
          alert(`FIREBASE ERROR: Unauthorized Domain\nPlease add "${currentDomain}" to your Firebase Console > Authentication > Settings > Authorized Domains.`);
        }
        toast.error(message, { duration: 5000 });
      } finally {
        setLoading(false);
      }
    };

    checkRedirectResult();
  }, [navigate]);

  const handleGoogleLogin = async () => {
    if (isDemoMode) {
      toast.error('Google Sign-In requires a valid Firebase configuration. Please use "Demo Login (Quick Pass)" to start instantly!', { duration: 5000 });
      return;
    }

    setLoading(true);
    const provider = new GoogleAuthProvider();
    
    try {
      // Check if we are in an iframe (AI Studio Preview) or in a standalone tab (Render/Shared link)
      const isIframe = window.self !== window.top;
      
      if (isIframe) {
        // Popups work better in the AI Studio environment
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        await syncUserProfile(user);
        toast.success('Successfully signed in!');
        navigate('/dashboard');
      } else {
        // Redirect is often more reliable for external hostnames like Render or Cloud Run
        await signInWithRedirect(auth, provider);
      }
    } catch (error: any) {
      console.error('Full Login Error:', error);
      
      let message = 'Failed to login';
      if (error.code === 'auth/popup-blocked') {
        message = 'Popup blocked! Please allow popups or try again.';
      } else if (error.code === 'auth/unauthorized-domain') {
        const currentDomain = window.location.host;
        message = `Unauthorized Domain. Please check if "${currentDomain}" is added to Firebase Authorized Domains.`;
        // Even show the alert again just in case
        alert(`FIREBASE ERROR: Unauthorized Domain\nPlease add "${currentDomain}" to your Firebase Console > Authentication > Settings > Authorized Domains.`);
      }
      
      toast.error(message, { duration: 5000 });
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    setDemoLoading(true);
    const demoUser = {
      uid: 'demo-user-123',
      email: 'demo@truelinesolution.com',
      displayName: 'Demo User',
      photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      role: 'user'
    };
    localStorage.setItem('demo_user', JSON.stringify(demoUser));
    toast.success('Successfully signed in as Demo User!', { duration: 2500 });
    setTimeout(() => {
      window.location.href = '/dashboard';
    }, 500);
  };

  const syncUserProfile = async (user: any) => {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: new Date().toISOString(),
        role: 'user'
      });
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute top-0 right-0 -mr-24 -mt-24 w-96 h-96 bg-indigo-950/20 rounded-full blur-[120px] opacity-40" />
      <div className="absolute bottom-0 left-0 -ml-24 -mb-24 w-96 h-96 bg-indigo-950/20 rounded-full blur-[120px] opacity-40" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md relative z-10"
      >
        <Card className="bg-card border-border shadow-2xl rounded-[32px] overflow-hidden">
          <CardHeader className="pt-12 pb-8 text-center bg-secondary/20 border-b border-border">
            <div className="flex justify-center mb-6">
              <TruelineLogo iconSize={48} showText={false} />
            </div>
            <CardTitle className="text-3xl font-black text-foreground tracking-tight">Welcome Back</CardTitle>
            <CardDescription className="text-muted-foreground font-medium mt-2">Sign in to manage your AI voice agents.</CardDescription>
          </CardHeader>
          <CardContent className="p-10 space-y-6">
            <Button 
              onClick={handleGoogleLogin}
              disabled={loading || demoLoading}
              className="w-full h-14 bg-secondary hover:bg-secondary/80 text-foreground border-2 border-border rounded-2xl font-bold flex items-center justify-center gap-3 transition-all active:scale-[0.98]"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
              ) : (
                <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
              )}
              Continue with Google
            </Button>

            <Button 
              onClick={handleDemoLogin}
              disabled={loading || demoLoading}
              className="w-full h-14 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold flex items-center justify-center gap-3 transition-all active:scale-[0.98] shadow-lg shadow-indigo-600/20"
            >
              {demoLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-indigo-200" />
              )}
              Demo Login (Quick Pass)
            </Button>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border"></span>
              </div>
              <div className="relative flex justify-center text-xs uppercase font-black tracking-widest text-muted-foreground">
                <span className="bg-card px-4">Secure Access</span>
              </div>
            </div>

            <p className="text-center text-xs text-muted-foreground font-medium leading-relaxed">
              By continuing, you agree to our <a href="#" className="text-indigo-400 font-bold hover:underline">Terms of Service</a> and <a href="#" className="text-indigo-400 font-bold hover:underline">Privacy Policy</a>.
            </p>
          </CardContent>
        </Card>
        
        <p className="text-center mt-8 text-muted-foreground text-xs font-bold uppercase tracking-widest">
          Powered by <span className="text-indigo-400">Trueline Solution</span>
        </p>
      </motion.div>
    </div>
  );
}
