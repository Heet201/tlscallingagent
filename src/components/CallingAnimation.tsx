import { motion, AnimatePresence } from "motion/react";
import React from "react";
import { cn } from "../lib/utils";

interface CallingAnimationProps {
  status: 'idle' | 'dialing' | 'ringing' | 'connected' | 'completed';
  agentName: string;
  onHangUp: () => void;
  onDial: () => void;
  waveHeights: number[];
  isAiSpeaking: boolean;
  isAiThinking: boolean;
  statsTotalCalls?: number;
}

export default function CallingAnimation({
  status,
  agentName,
  onHangUp,
  onDial,
  waveHeights,
  isAiSpeaking,
  isAiThinking,
  statsTotalCalls = 12840
}: CallingAnimationProps) {
  return (
    <div className="relative w-[360px] h-[480px] flex items-center justify-center" style={{ perspective: "800px" }}>

      {/* Pulse rings during dial/ring */}
      <AnimatePresence>
        {(status === 'dialing' || status === 'ringing') && (
          [1, 2, 3].map((i) => (
            <motion.div
              key={i}
              className="absolute w-[310px] h-[310px] rounded-full border border-indigo-500/40 pointer-events-none"
              initial={{ scale: 0.8, opacity: 0.5 }}
              animate={{ scale: [0.85, 1.45], opacity: [0.6, 0] }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 2.5,
                repeat: Infinity,
                delay: i * 0.8,
                ease: "easeOut",
              }}
            />
          ))
        )}
        {status === 'connected' && isAiSpeaking && (
          <motion.div
            className="absolute w-[320px] h-[320px] rounded-full border border-emerald-500/20 blur-sm pointer-events-none"
            animate={{ scale: [0.95, 1.15, 0.95], opacity: [0.3, 0.1, 0.3] }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}
      </AnimatePresence>

      {/* Floating 3D Phone */}
      <motion.div
        className="relative"
        style={{ transformStyle: "preserve-3d" }}
        animate={{
          y: status !== 'idle' ? [0, -10, 0] : [0, -4, 0],
          rotateY: status !== 'idle' ? [-8, 8, -8] : [-3, 3, -3],
          rotateX: [4, 4, 4],
        }}
        transition={{
          duration: status !== 'idle' ? 3.5 : 5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        {/* Phone Case */}
        <div className={cn(
          "w-[240px] h-[420px] rounded-[42px] bg-gradient-to-b from-slate-950 via-indigo-950/95 to-black border-2 flex flex-col items-center overflow-hidden transition-all duration-500 shadow-2xl",
          status === 'idle' && "border-slate-800/80 shadow-slate-950/50",
          status === 'dialing' && "border-amber-500/50 shadow-amber-500/10",
          status === 'ringing' && "border-blue-500/50 shadow-blue-500/10",
          status === 'connected' && "border-emerald-500/60 shadow-emerald-500/15",
          status === 'completed' && "border-red-500/50 shadow-red-500/10"
        )}>
          {/* Inner Screen */}
          <div className="flex-1 w-full flex flex-col items-center p-3.5 relative">
            {/* Notch */}
            <div className="w-20 h-4 rounded-full bg-slate-950 mb-6 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/40 mr-6" />
              <div className="w-3.5 h-1.5 rounded-full bg-slate-900" />
            </div>

            {/* Avatar container */}
            <div className="mb-3 relative">
              <AnimatePresence>
                {status === 'connected' && isAiSpeaking && (
                  <motion.div
                    className="absolute -inset-1.5 rounded-full bg-emerald-500/25 pointer-events-none"
                    animate={{ scale: [1, 1.35, 1] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  />
                )}
              </AnimatePresence>
              <div className={cn(
                "w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 shadow-inner relative z-10",
                status === 'idle' && "bg-slate-800/80 text-slate-400",
                status === 'dialing' && "bg-amber-500/15 text-amber-400 border border-amber-500/20",
                status === 'ringing' && "bg-blue-500/15 text-blue-400 border border-blue-500/20",
                status === 'connected' && "bg-emerald-500/25 text-emerald-400 border border-emerald-500/30",
                status === 'completed' && "bg-red-500/15 text-red-400 border border-red-500/20"
              )}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn(status !== 'idle' && status !== 'completed' && "animate-pulse")}>
                  {status === 'connected' ? (
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  ) : (
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  )}
                  {status === 'connected' && (
                    <path d="M19 10v1a7 7 0 0 1-14 0v-1M12 19v4M8 23h8" />
                  )}
                </svg>
              </div>
            </div>

            {/* Caller Text Info */}
            <p className="margin-0 text-base font-black text-indigo-100 text-center truncate max-w-full tracking-tight">
              {status === 'idle' ? "Smart Assistant" : agentName}
            </p>
            <p className="margin-0 text-xs font-bold text-indigo-400 text-center mt-2 tracking-wider uppercase">
              {status === 'idle' && "Ready to simulate"}
            </p>

            {/* Animated Waveform bars */}
            <div className="flex items-center justify-center gap-2 h-12 my-4 bg-black/40 rounded-2xl px-4 w-full border border-white/5">
              {waveHeights.slice(0, 8).map((height, i) => (
                <motion.div
                  key={i}
                  className={cn(
                    "w-1.5 rounded-full min-h-[6px]",
                    status !== 'connected' ? "bg-slate-800" : isAiSpeaking ? "bg-emerald-500" : isAiThinking ? "bg-amber-500 animate-pulse" : "bg-indigo-500/60"
                  )}
                  animate={{ height: status === 'connected' ? `${Math.max(4, height / 1.6)}px` : "4px" }}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 15
                  }}
                />
              ))}
            </div>

            {/* Simulated Handset Dial/End Buttons */}
            <div className="flex gap-4 mt-auto w-full justify-center">
              {status === 'idle' ? (
                <button
                  onClick={onDial}
                  className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 flex items-center justify-center cursor-pointer transition-all active:scale-90 text-white shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/35"
                  aria-label="Call"
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" className="transform rotate-[0deg]">
                    <path d="M6.62 10.79a15.15 15.15 0 006.59 6.59l2.2-2.2a1 1 0 011.11-.27c1.12.42 2.33.64 3.57.64a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.24.22 2.45.64 3.57a1 1 0 01-.28 1.1l-2.24 2.22z" />
                  </svg>
                </button>
              ) : (
                <button
                  onClick={onHangUp}
                  className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center cursor-pointer transition-all active:scale-90 text-white shadow-lg shadow-red-500/20 hover:shadow-red-500/35"
                  aria-label="Hang up"
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" className="transform rotate-[135deg]">
                    <path d="M6.62 10.79a15.15 15.15 0 006.59 6.59l2.2-2.2a1 1 0 011.11-.27c1.12.42 2.33.64 3.57.64a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.24.22 2.45.64 3.57a1 1 0 01-.28 1.1l-2.24 2.22z" />
                  </svg>
                </button>
              )}
            </div>
          </div>
          <div className="w-16 h-2.5 rounded-full bg-white/10 mb-3 mt-auto shrink-0" />
        </div>
      </motion.div>

    </div>
  );
}
