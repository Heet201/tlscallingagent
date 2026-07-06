import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, Menu, Mic, Upload, X } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { TruelineLogo } from '../components/TruelineLogo';

export default function LandingPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cursorGlowRef = useRef<HTMLDivElement | null>(null);
  const scanGlowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const localUser = localStorage.getItem('demo_user');
    if (localUser) {
      try {
        setUser(JSON.parse(localUser));
        return;
      } catch (e) {
        console.error('Error parsing local user:', e);
      }
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let particles: Array<{ x: number; y: number; vx: number; vy: number; r: number }> = [];

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.min(90, Math.floor((w * h) / 18000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.6,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      });

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 140) {
            ctx.strokeStyle = `rgba(139,107,255,${0.12 * (1 - dist / 140)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      particles.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,233,255,0.55)';
        ctx.fill();
      });

      requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    const cursorGlow = cursorGlowRef.current;
    const scanGlow = scanGlowRef.current;
    if (!cursorGlow || !scanGlow) return;

    const onMove = (event: MouseEvent) => {
      cursorGlow.style.left = `${event.clientX}px`;
      cursorGlow.style.top = `${event.clientY}px`;
      scanGlow.style.setProperty('--cx', `${event.clientX}px`);
      scanGlow.style.setProperty('--cy', `${event.clientY}px`);
    };

    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  useEffect(() => {
    const revealItems = document.querySelectorAll<HTMLElement>('.reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('[data-count]');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const node = entry.target;
          const target = Number(node.getAttribute('data-count') || '0');
          const suffix = node.getAttribute('data-suffix') || '';
          let current = 0;
          const step = Math.max(1, target / 50);
          const interval = window.setInterval(() => {
            current += step;
            if (current >= target) {
              current = target;
              window.clearInterval(interval);
            }
            node.textContent = `${Math.round(current)}${suffix}`;
          }, 20);
          observer.unobserve(node);
        });
      },
      { threshold: 0.4 }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const cards = document.querySelectorAll<HTMLElement>('[data-tilt]');
    cards.forEach((card) => {
      const onMove = (event: MouseEvent) => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const rx = ((y / rect.height) - 0.5) * -9;
        const ry = ((x / rect.width) - 0.5) * 9;
        card.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(4px)`;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
      };
      const onLeave = () => {
        card.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg)';
      };
      card.addEventListener('mousemove', onMove);
      card.addEventListener('mouseleave', onLeave);
      return () => {
        card.removeEventListener('mousemove', onMove);
        card.removeEventListener('mouseleave', onLeave);
      };
    });
  }, []);

  useEffect(() => {
    const rings = document.querySelectorAll<HTMLElement>('.ring');
    const onScroll = () => {
      const y = window.scrollY;
      rings.forEach((ring, index) => {
        ring.style.marginTop = `${y * 0.04 * (index + 1)}px`;
      });
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogin = () => navigate('/login');

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'Solutions', href: '#features' },
    { label: 'Pricing', href: '#features' },
    { label: 'Resources', href: '#features' },
  ];

  const features = [
    {
      title: 'Bulk CSV Upload',
      desc: 'Upload thousands of contacts in seconds. Our system handles the rest.',
      icon: Upload,
      accent: 'bg-indigo-50 text-indigo-600 border border-indigo-100',
    },
    {
      title: 'Natural Voice AI',
      desc: 'Ultra-realistic voices that sound indistinguishable from humans.',
      icon: Mic,
      accent: 'bg-emerald-50 text-emerald-600 border border-emerald-100',
    },
    {
      title: 'Real-time Analytics',
      desc: 'Track every call, transcription, and conversion in real-time.',
      icon: BarChart3,
      accent: 'bg-amber-50 text-amber-600 border border-amber-100',
    },
  ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#03030a] text-[#f3f3ff] selection:bg-violet-500/30 selection:text-white">
      <style>{`
        :root {
          --bg:#03030a;
          --panel: rgba(255,255,255,0.04);
          --panel-border: rgba(139,92,255,0.22);
          --violet:#8b6bff;
          --violet-soft: rgba(139,107,255,0.45);
          --cyan:#00e9ff;
          --magenta:#ff4fd8;
          --green:#00ffb2;
          --text:#f3f3ff;
          --text-dim:#9c9cbe;
          --text-faint:#5a5a80;
        }
        *{box-sizing:border-box; margin:0; padding:0;}
        html{scroll-behavior:smooth;}
        body{background:var(--bg); color:var(--text); font-family:'Inter',sans-serif; overflow-x:hidden; cursor:default;}
        @media (prefers-reduced-motion: reduce){ *{animation-duration:.01ms !important; transition-duration:.01ms !important; scroll-behavior:auto !important;} }
        a{color:inherit; text-decoration:none;}
        h1,h2,h3{font-family:'Space Grotesk',sans-serif;}
        .wrap{max-width:1180px; margin:0 auto; padding:0 40px;}
        #net{position:fixed; inset:0; z-index:0; width:100%; height:100%;}
        .grid-floor{position:fixed; left:0; right:0; bottom:0; height:60vh; z-index:0; pointer-events:none; background-image:linear-gradient(rgba(139,107,255,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(139,107,255,.18) 1px, transparent 1px); background-size:46px 46px; transform:perspective(500px) rotateX(72deg) translateY(0); transform-origin:bottom; mask-image:linear-gradient(to top, rgba(0,0,0,.9), transparent 85%); opacity:.55;}
        .scan-glow{position:fixed; inset:0; z-index:0; pointer-events:none; background:radial-gradient(600px circle at var(--cx,50%) var(--cy,20%), rgba(139,107,255,.10), transparent 60%);}
        .noise-overlay{position:fixed; inset:0; z-index:1; pointer-events:none; opacity:.035; mix-blend-mode:overlay; background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");}
        .cursor-glow{position:fixed; width:420px; height:420px; border-radius:50%; z-index:2; pointer-events:none; background:radial-gradient(circle, rgba(139,107,255,.10), transparent 65%); transform:translate(-50%,-50%); transition:opacity .3s ease; left:var(--mx,50%); top:var(--my,50%);}
        header{position:sticky; top:0; z-index:50; backdrop-filter:blur(18px); background:rgba(3,3,10,0.6); border-bottom:1px solid rgba(139,107,255,.18);}
        .navrow{display:flex; align-items:center; justify-content:space-between; padding:16px 40px; max-width:1180px; margin:0 auto;}
        .brand{display:flex; align-items:center; gap:10px; font-weight:700; font-size:15px;}
        .brand-mark{width:32px;height:32px;border-radius:9px; background:linear-gradient(135deg,var(--violet),var(--cyan)); display:flex; align-items:center; justify-content:center; box-shadow:0 0 22px -2px var(--violet-soft); animation:mark-spin 8s linear infinite; transform-style:preserve-3d;}
        @keyframes mark-spin{0%,92%,100%{transform:rotateY(0deg);}96%{transform:rotateY(180deg);}}
        .brand-mark svg{width:16px;height:16px;}
        .brand span{display:block; font-size:8.5px; letter-spacing:.18em; color:var(--cyan); font-weight:600;}
        nav.links{display:flex; gap:32px; font-size:13px; color:var(--text-dim); letter-spacing:.02em;}
        nav.links a{position:relative; padding-bottom:4px;}
        nav.links a::after{content:''; position:absolute; left:0; bottom:0; width:0; height:1px; background:linear-gradient(90deg,var(--violet),var(--cyan)); transition:width .25s ease;}
        nav.links a:hover{color:var(--text);} nav.links a:hover::after{width:100%;}
        .nav-cta{display:flex; align-items:center; gap:14px;}
        .btn-ghost{font-size:13px; color:var(--text-dim); padding:9px 16px;}
        .btn-ghost:hover{color:var(--text);} .btn-primary{position:relative; font-size:13px; font-weight:600; color:#fff; padding:10px 20px; border-radius:10px; background:linear-gradient(135deg,var(--violet),#5b2fe0); box-shadow:0 0 26px -4px var(--violet-soft); display:inline-block; overflow:hidden;}
        .btn-primary::before{content:''; position:absolute; inset:0; background:linear-gradient(120deg, transparent 30%, rgba(255,255,255,.5), transparent 70%); transform:translateX(-120%); transition:transform .6s ease;} .btn-primary:hover::before{transform:translateX(120%);} .hero{position:relative; z-index:2; padding:120px 40px 80px; display:grid; grid-template-columns:1.1fr .9fr; gap:40px; align-items:center; max-width:1180px; margin:0 auto;}
        .eyebrow{display:inline-flex; align-items:center; gap:9px; font-size:11px; letter-spacing:.1em; color:var(--cyan); font-weight:600; border:1px solid rgba(0,233,255,.35); background:rgba(0,233,255,.07); padding:7px 16px; border-radius:30px; margin-bottom:24px; box-shadow:0 0 20px -6px rgba(0,233,255,.5);} .eyebrow i{width:6px;height:6px;border-radius:50%; background:var(--cyan); box-shadow:0 0 8px 2px var(--cyan); animation:blink 1.6s infinite;} @keyframes blink{0%,100%{opacity:1;} 50%{opacity:.3;}}
        .hero h1{font-size:54px; line-height:1.06; font-weight:700; letter-spacing:-0.02em; margin-bottom:22px;}
        .hero h1 .grad{background:linear-gradient(100deg, var(--violet), var(--cyan), var(--magenta)); background-size:200% auto; -webkit-background-clip:text; background-clip:text; color:transparent; animation:grad-shift 6s ease-in-out infinite; position:relative;} @keyframes grad-shift{0%,100%{background-position:0% 50%;}50%{background-position:100% 50%;}}
        .hero p.sub{font-size:16px; color:var(--text-dim); max-width:470px; line-height:1.65; margin-bottom:32px;}
        .hero-ctas{display:flex; gap:14px;}
        .btn-lg{padding:15px 28px; border-radius:12px; font-weight:600; font-size:14.5px; display:inline-flex; align-items:center; gap:8px; position:relative; overflow:hidden;}
        .btn-lg.primary{color:#fff; background:linear-gradient(135deg,var(--violet),#5b2fe0); box-shadow:0 0 40px -8px var(--violet-soft), 0 16px 34px -14px rgba(0,0,0,.6);} .btn-lg.primary::before{content:''; position:absolute; inset:0; background:linear-gradient(120deg, transparent 30%, rgba(255,255,255,.5), transparent 70%); transform:translateX(-130%); transition:transform .7s ease;} .btn-lg.primary:hover::before{transform:translateX(130%);} .btn-lg.outline{color:var(--text); border:1px solid rgba(139,107,255,.35); background:rgba(255,255,255,.02);} .btn-lg.outline:hover{border-color:rgba(0,233,255,.5); box-shadow:0 0 24px -8px rgba(0,233,255,.5);}
        .reveal{opacity:0; transform:translateY(34px); transition:opacity .8s cubic-bezier(.2,.7,.2,1), transform .8s cubic-bezier(.2,.7,.2,1);} .reveal.in{opacity:1; transform:translateY(0);} .reveal.d1{transition-delay:.08s;} .reveal.d2{transition-delay:.16s;} .reveal.d3{transition-delay:.24s;} .reveal.d4{transition-delay:.32s;}
        .hero-visual{perspective:1300px; display:flex; justify-content:center; position:relative; height:460px;}
        .ring{position:absolute; border:1px solid rgba(139,107,255,.28); border-radius:50%; transform-style:preserve-3d;}
        .ring.r1{width:320px; height:320px; top:60px; transform:rotateX(74deg); animation:spin 13s linear infinite;}
        .ring.r2{width:390px; height:390px; top:24px; border-color:rgba(0,233,255,.2); transform:rotateX(74deg) rotateZ(45deg); animation:spin 19s linear infinite reverse;}
        .ring.r3{width:450px; height:450px; top:0px; border-color:rgba(255,79,216,.14); border-style:dashed; transform:rotateX(74deg) rotateZ(20deg); animation:spin 26s linear infinite;}
        @keyframes spin{from{transform:rotateX(74deg) rotateZ(0deg);}to{transform:rotateX(74deg) rotateZ(360deg);}}
        .ring i{position:absolute; width:8px; height:8px; border-radius:50%; background:var(--cyan); box-shadow:0 0 16px 4px rgba(0,233,255,.8); top:-4px; left:calc(50% - 4px);} .ring.r2 i{background:var(--violet); box-shadow:0 0 16px 4px rgba(139,107,255,.8);} .ring.r3 i{background:var(--magenta); box-shadow:0 0 16px 4px rgba(255,79,216,.7); width:6px; height:6px;}
        .hero-phone{width:230px; height:410px; border-radius:40px; margin-top:26px; background:linear-gradient(160deg,#12121e,#06060c); border:1px solid rgba(139,107,255,.35); box-shadow:0 50px 90px -26px rgba(0,0,0,.8), 0 0 70px -6px var(--violet-soft), inset 0 0 0 1px rgba(255,255,255,.04); transform-style:preserve-3d; animation:phone-float 6s ease-in-out infinite; padding:28px 18px; display:flex; flex-direction:column; align-items:center; gap:16px; position:relative; overflow:hidden;}
        .hero-phone .scanline{position:absolute; left:0; right:0; height:40%; background:linear-gradient(180deg, transparent, rgba(0,233,255,.12), transparent); animation:scan 3.2s linear infinite;}
        @keyframes scan{0%{top:-40%;}100%{top:100%;}}
        @keyframes phone-float{0%,100%{transform:rotateY(-17deg) rotateX(5deg) translateY(0px);}50%{transform:rotateY(-11deg) rotateX(2deg) translateY(-16px);}}
        .hero-phone::before{content:''; width:44px; height:5px; background:rgba(255,255,255,.2); border-radius:4px; z-index:2;}
        .agent-avatar{width:54px;height:54px;border-radius:50%; margin-top:8px; z-index:2; background:radial-gradient(circle at 35% 30%, #b3a3ff, #5b2fe0 70%); box-shadow:0 0 28px 6px rgba(139,107,255,.55); display:flex; align-items:center; justify-content:center; animation:mic-pulse 2.4s ease-in-out infinite;}
        @keyframes mic-pulse{0%{box-shadow:0 0 0 0 rgba(139,107,255,.4), 0 0 28px 6px rgba(139,107,255,.55);}70%{box-shadow:0 0 0 16px rgba(139,107,255,0), 0 0 28px 6px rgba(139,107,255,.55);}100%{box-shadow:0 0 0 0 rgba(139,107,255,0), 0 0 28px 6px rgba(139,107,255,.55);}}
        .agent-avatar svg{width:22px;height:22px; color:#fff;}
        .hero-phone h4{font-size:13px; z-index:2;}
        .hero-phone .status{font-size:10.5px; color:var(--green); display:flex; align-items:center; gap:6px; z-index:2;}
        .hero-phone .status i{width:6px;height:6px;border-radius:50%;background:var(--green); box-shadow:0 0 8px 2px rgba(0,255,178,.7);} .wave{display:flex; gap:3px; height:22px; align-items:center; z-index:2;} .wave span{width:3px; border-radius:2px; background:linear-gradient(180deg,var(--cyan),var(--violet)); animation:wv 1.1s ease-in-out infinite;}
        .wave span:nth-child(1){height:8px;} .wave span:nth-child(2){height:18px; animation-delay:.1s;} .wave span:nth-child(3){height:11px; animation-delay:.2s;} .wave span:nth-child(4){height:20px; animation-delay:.3s;} .wave span:nth-child(5){height:9px; animation-delay:.4s;} .wave span:nth-child(6){height:15px; animation-delay:.5s;} @keyframes wv{0%,100%{transform:scaleY(.4);}50%{transform:scaleY(1);}}
        .call-pills{display:flex; gap:20px; margin-top:auto; padding-bottom:6px; z-index:2;}
        .call-pill{width:38px;height:38px;border-radius:50%; display:flex; align-items:center; justify-content:center;}
        .call-pill.end{background:#ff3d6b; box-shadow:0 0 20px -2px rgba(255,61,107,.7);} .call-pill.accept{background:var(--green); box-shadow:0 0 20px -2px rgba(0,255,178,.7);} .call-pill svg{width:15px;height:15px; color:#050508;}
        .stats-strip{position:relative; z-index:2; border-top:1px solid rgba(139,107,255,.18); border-bottom:1px solid rgba(139,107,255,.18); background:rgba(255,255,255,.02); backdrop-filter:blur(6px);} .stats-grid{max-width:1180px; margin:0 auto; padding:50px 40px; display:grid; grid-template-columns:repeat(4,1fr); gap:20px; text-align:center;}
        .stat-num{font-family:'JetBrains Mono'; font-size:36px; font-weight:600; background:linear-gradient(100deg,var(--text),var(--cyan)); -webkit-background-clip:text; background-clip:text; color:transparent; text-shadow:0 0 30px rgba(0,233,255,.25);} .stat-cap{font-size:11px; letter-spacing:.1em; color:var(--text-faint); text-transform:uppercase; margin-top:9px;}
        .section{position:relative; z-index:2; padding:120px 40px; max-width:1180px; margin:0 auto;}
        .section-head{text-align:center; max-width:560px; margin:0 auto 64px;} .section-head .tag{font-size:11px; letter-spacing:.14em; color:var(--violet); text-transform:uppercase; font-weight:600; margin-bottom:14px; display:block;} .section-head h2{font-size:36px; font-weight:700; margin-bottom:14px; letter-spacing:-.01em;} .section-head p{color:var(--text-dim); font-size:15px; line-height:1.6;}
        .feature-grid{display:grid; grid-template-columns:repeat(3,1fr); gap:22px;} .feature-card{background:linear-gradient(160deg, rgba(139,107,255,.06), rgba(255,255,255,.02)); border:1px solid var(--panel-border); border-radius:20px; padding:32px 26px; transform-style:preserve-3d; transition:transform .15s ease, box-shadow .3s ease, border-color .3s ease; position:relative; overflow:hidden;} .feature-card::after{content:''; position:absolute; inset:0; opacity:0; transition:opacity .3s ease; background:radial-gradient(circle at var(--mx,50%) var(--my,50%), rgba(139,107,255,.2), transparent 60%);} .feature-card:hover{border-color:rgba(0,233,255,.4); box-shadow:0 30px 60px -22px rgba(0,0,0,.7), 0 0 40px -14px rgba(0,233,255,.35);} .feature-card:hover::after{opacity:1;} .corner{position:absolute; width:14px; height:14px; border-color:rgba(0,233,255,.5); opacity:0; transition:opacity .3s ease;} .feature-card:hover .corner{opacity:1;} .corner.tl{top:10px; left:10px; border-top:1px solid; border-left:1px solid;} .corner.br{bottom:10px; right:10px; border-bottom:1px solid; border-right:1px solid;} .feature-icon{width:46px;height:46px;border-radius:13px; margin-bottom:20px; background:linear-gradient(150deg, rgba(139,107,255,.28), rgba(0,233,255,.08)); border:1px solid rgba(139,107,255,.4); display:flex; align-items:center; justify-content:center; box-shadow:0 0 22px -8px var(--violet-soft);} .feature-icon svg{width:20px;height:20px; color:var(--cyan);} .feature-card h3{font-size:16.5px; margin-bottom:10px;} .feature-card p{font-size:13.5px; color:var(--text-dim); line-height:1.6;}
        .cta-band{position:relative; z-index:2; margin:40px auto 110px; max-width:1100px; border-radius:28px; padding:70px 50px; text-align:center; background:linear-gradient(150deg, rgba(139,107,255,.18), rgba(0,233,255,.06)); border:1px solid rgba(139,107,255,.4); box-shadow:inset 0 0 70px -18px var(--violet-soft), 0 0 60px -20px rgba(0,233,255,.3); overflow:hidden;}
        .cta-band::before{content:''; position:absolute; inset:-2px; z-index:-1; border-radius:30px; background:conic-gradient(from 0deg, var(--violet), var(--cyan), var(--magenta), var(--violet)); opacity:.35; filter:blur(18px); animation:rotate-border 8s linear infinite;} @keyframes rotate-border{to{transform:rotate(360deg);}}
        .cta-band h2{font-size:32px; margin-bottom:14px;} .cta-band p{color:var(--text-dim); font-size:14.5px; margin-bottom:30px;}
        footer{position:relative; z-index:2; border-top:1px solid rgba(139,107,255,.15); padding:32px 40px; text-align:center; color:var(--text-faint); font-size:12.5px;}
        @media (max-width:960px){ nav.links{display:none;} .hero{grid-template-columns:1fr; padding-top:70px;} .stats-grid{grid-template-columns:repeat(2,1fr);} .feature-grid{grid-template-columns:1fr;} .hero h1{font-size:38px;}}
      `}</style>

      <canvas ref={canvasRef} id="net" />
      <div className="grid-floor" />
      <div ref={scanGlowRef} className="scan-glow" />
      <div className="noise-overlay" />
      <div ref={cursorGlowRef} className="cursor-glow" />

      <header>
        <div className="navrow">
          <div className="brand">
            <div className="brand-mark">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 2a5 5 0 0 0-5 5v5a5 5 0 0 0 10 0V7a5 5 0 0 0-5-5Z" stroke="white" strokeWidth="1.6" />
                <path d="M6 12a6 6 0 0 0 12 0M12 21v-3" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              Trueline<span>SOLUTION</span>
            </div>
          </div>
          <nav className="links">
            {navLinks.map((item) => (
              <a key={item.label} href={item.href}>{item.label}</a>
            ))}
          </nav>
          <div className="nav-cta">
            <a className="btn-ghost" href="#">Sign in</a>
            <a className="btn-primary" href="#">Start Free Trial</a>
          </div>
        </div>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow reveal in">
            <i />NEXT-GEN AI VOICE AGENTS
          </div>
          <h1 className="reveal in d1">
            Scale Your Sales <span className="grad">Without the Staff.</span>
          </h1>
          <p className="sub reveal in d2">
            Automate thousands of personalized business calls simultaneously. Our AI agents sound human, handle objections, and close deals 24/7.
          </p>
          <div className="hero-ctas reveal in d3">
            <a className="btn-lg primary" href="#" onClick={handleLogin}>
              Start Free Trial <ArrowRight size={16} />
            </a>
            <a className="btn-lg outline" href="#">▶ Watch Demo</a>
          </div>
        </div>

        <div className="hero-visual reveal in d2">
          <div className="ring r3"><i /></div>
          <div className="ring r2"><i /></div>
          <div className="ring r1"><i /></div>
          <div className="hero-phone">
            <div className="scanline" />
            <div className="agent-avatar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z" />
                <path d="M19 11a7 7 0 0 1-14 0M12 18v3" />
              </svg>
            </div>
            <h4>AI Voice Agent</h4>
            <div className="status"><i />Responding call...</div>
            <div className="wave">
              <span /><span /><span /><span /><span /><span />
            </div>
            <div className="call-pills">
              <div className="call-pill end">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 9c-2.5 0-4.8.6-6.8 1.7a1 1 0 0 0-.4 1.4l1.1 1.9a1 1 0 0 0 1.3.4c.9-.4 1.8-.7 2.8-.8v-2c0-.4.3-.7.7-.8 1.5-.3 3-.3 4.5 0 .4.1.7.4.7.8v2c1 .1 1.9.4 2.8.8a1 1 0 0 0 1.3-.4l1.1-1.9a1 1 0 0 0-.4-1.4C16.8 9.6 14.5 9 12 9Z" />
                </svg>
              </div>
              <div className="call-pill accept">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6.6 10.8a15.9 15.9 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2c1.2.4 2.5.6 3.8.7.6 0 1 .5 1 1V20a1 1 0 0 1-1 1C10.5 21 3 13.5 3 4.8a1 1 0 0 1 1-1H7c.5 0 1 .4 1 1 .1 1.3.3 2.6.7 3.8.1.4 0 .8-.3 1.1l-2.2 2.1Z" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-strip">
        <div className="stats-grid">
          <div className="reveal">
            <div className="stat-num" data-count="10" data-suffix="M+">
              0
            </div>
            <div className="stat-cap">Calls Handled</div>
          </div>
          <div className="reveal d1">
            <div className="stat-num" data-count="85" data-suffix="%">
              0
            </div>
            <div className="stat-cap">Cost Reduction</div>
          </div>
          <div className="reveal d2">
            <div className="stat-num" data-count="50" data-suffix="+">
              0
            </div>
            <div className="stat-cap">Languages</div>
          </div>
          <div className="reveal d3">
            <div className="stat-num" data-count="94" data-suffix="%">
              0
            </div>
            <div className="stat-cap">Success Rate</div>
          </div>
        </div>
      </section>

      <section className="section" id="features">
        <div className="section-head reveal">
          <span className="tag">// Core Systems</span>
          <h2>Everything you need to automate outreach.</h2>
          <p>Powerful features for high-growth businesses.</p>
        </div>
        <div className="feature-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className={`feature-card reveal d${index}`} data-tilt>
                <div className="corner tl" />
                <div className="corner br" />
                <div className={`feature-icon ${feature.accent}`}>
                  <Icon size={20} />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="cta-band reveal">
          <h2>Ready to put your outreach on autopilot?</h2>
          <p>Start closing more deals today — no staff, no scripts, no burnout.</p>
          <a className="btn-lg primary" href="#" onClick={handleLogin}>Start Free Trial →</a>
        </div>
      </section>

      <footer>© 2026 Trueline Solution. All rights reserved.</footer>
    </div>
  );
}
