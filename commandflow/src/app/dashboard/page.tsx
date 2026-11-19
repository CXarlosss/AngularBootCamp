"use client";

import React, { useRef, useState } from 'react';
import { Terminal, Cpu, Network, Database, Activity, Shield } from 'lucide-react';
import { useOllamaTelemetry } from '@/features/telemetry/hooks/useOllamaTelemetry';
import { useForgeMetrics } from '@/features/telemetry/api/useForgeMetrics';
import { useSupabaseRealtime } from '@/features/telemetry/hooks/useSupabaseRealtime';

const BentoCard = ({ children, className = "", title, icon: Icon }: any) => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div 
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md transition-all hover:bg-white/10 group ${className}`}
    >
      {/* Spotlight Glow Effect tracking cursor */}
      <div 
        className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out"
        style={{
          background: `radial-gradient(400px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(255,255,255,0.06), transparent 40%)`
        }}
      />
      
      <div className="relative z-10 p-6 flex flex-col h-full">
        {title && (
          <div className="flex items-center gap-3 mb-4">
            {Icon && <Icon className="w-4 h-4 text-[#00FFCC]" />}
            <h3 className="font-mono text-[10px] tracking-widest text-white/50 uppercase">{title}</h3>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};

export default function CyberDashboard() {
  const { telemetry } = useOllamaTelemetry(2000); // Polling cada 2s
  const { data: forgeMetrics, isFetching } = useForgeMetrics(); // 0ms Local-First Cache + Revalidación
  const { isPulsing: isSupabasePulsing } = useSupabaseRealtime(); // WebSocket Listeners

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-foreground relative overflow-hidden font-sans selection:bg-[#00FFCC]/30">
      
      {/* CSS Background Noise Texture */}
      <div 
        className="pointer-events-none absolute inset-0 opacity-[0.03]" 
        style={{ 
          backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' 
        }}
      />
      
      {/* Ambient Neon Glows */}
      <div className="pointer-events-none absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#00FFCC]/5 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-20%] right-[-10%] w-[40%] h-[40%] rounded-full bg-[#B026FF]/5 blur-[120px]" />

      <main className="relative z-10 max-w-7xl mx-auto p-8 pt-24 min-h-screen flex flex-col">
        
        {/* Header */}
        <header className="mb-12 flex justify-between items-end">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tighter text-white mb-3">
              FORGE<span className="text-[#00FFCC]">.</span>IA
            </h1>
            <p className="font-mono text-xs text-white/40 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00FFCC] animate-pulse shadow-[0_0_8px_rgba(0,255,204,0.6)]"></span>
              SYSTEM_ONLINE // V.9.4.2 // ATOMIC_WORKSPACE
            </p>
          </div>
          
          <button className="hidden md:flex relative overflow-hidden rounded bg-[#B026FF]/10 px-6 py-2.5 border border-[#B026FF]/30 text-[#B026FF] font-mono text-[10px] uppercase tracking-widest transition-all hover:bg-[#B026FF]/20 hover:border-[#B026FF]/60 hover:shadow-[0_0_20px_rgba(176,38,255,0.3)]">
            Deploy Agent
          </button>
        </header>

        {/* Bento Grid layout */}
        <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-3 gap-4 flex-1 pb-12 auto-rows-fr">
          
          {/* Main Terminal */}
          <BentoCard className="md:col-span-2 md:row-span-2" title="Command Log" icon={Terminal}>
            <div className="flex-1 font-mono text-[11px] text-white/60 overflow-hidden flex flex-col justify-end gap-2.5">
              <p><span className="text-[#B026FF]">[SYS]</span> Initializing quantum routing protocol...</p>
              <p><span className="text-[#FF4500]">[WARN]</span> Node 4 telemetry degradation detected.</p>
              <p><span className="text-white/40">[NET]</span> Re-routing traffic to backup cluster.</p>
              <p><span className="text-[#00FFCC]">[SUCCESS]</span> 15,000 AWBs flushed to memory in 0ms.</p>
              <p className="animate-pulse text-white">_</p>
            </div>
          </BentoCard>

          {/* Core Load Metrics */}
          <BentoCard className="md:col-span-1 md:row-span-1" title="Core Load" icon={Cpu}>
            <div className="flex flex-col justify-center h-full">
              <div className="text-4xl font-bold text-white mb-2 tracking-tighter">
                {telemetry.cpuLoad}<span className="text-sm text-white/40 ml-1 font-normal">%</span>
              </div>
              <div className="w-full h-[3px] bg-white/10 rounded-full overflow-hidden mt-1">
                <div 
                  className="h-full bg-[#00FFCC] rounded-full shadow-[0_0_10px_rgba(0,255,204,0.8)] transition-all duration-1000 ease-in-out"
                  style={{ width: `${telemetry.cpuLoad}%` }}
                />
              </div>
            </div>
          </BentoCard>

          {/* Network Latency */}
          <BentoCard className="md:col-span-1 md:row-span-1" title="Network" icon={Network}>
            <div className="flex flex-col justify-center h-full">
              <div className="text-4xl font-bold text-white mb-2 tracking-tighter">
                0<span className="text-sm text-white/40 ml-1 font-mono font-normal">ms</span>
              </div>
              <p className="text-[10px] text-white/40 mt-1 font-mono uppercase tracking-widest">RUM: LOCAL_FIRST</p>
            </div>
          </BentoCard>

          {/* Telemetry Stream (FORGE.IA Metrics) */}
          <BentoCard className="md:col-span-2 md:row-span-1" title="Telemetry Stream" icon={Activity}>
            <div className="absolute top-4 right-4 text-right">
              <div className="text-[10px] text-white/40 font-mono tracking-widest uppercase">Leads Gen</div>
              <div className="text-white font-bold text-lg">{forgeMetrics.leadsGenerated.toLocaleString()}</div>
            </div>
            <div className="flex items-end h-full gap-1.5 w-full pt-6">
               {forgeMetrics.telemetryStream.slice(-10).map((val, i) => (
                 <div key={i} className="flex-1 bg-[#00FFCC]/20 rounded-t-[2px] hover:bg-[#00FFCC]/50 transition-all duration-300 relative group" style={{ height: `${val}%` }}>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#0A0A0A] text-[#00FFCC] text-[9px] font-mono px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity border border-[#00FFCC]/20 shadow-xl z-20">
                      {val}
                    </div>
                 </div>
               ))}
            </div>
          </BentoCard>

          {/* Security / RLS */}
          <BentoCard className="md:col-span-1 md:row-span-1" title="Security" icon={Shield}>
             <div className="flex items-center gap-4 h-full">
               <div className="w-12 h-12 rounded-full border border-[#FF4500]/30 bg-[#FF4500]/5 flex items-center justify-center">
                 <div className="w-8 h-8 rounded-full bg-[#FF4500]/20 shadow-[0_0_15px_rgba(255,69,0,0.6)] flex items-center justify-center animate-pulse">
                   <Shield className="w-3.5 h-3.5 text-[#FF4500]" />
                 </div>
               </div>
               <div>
                 <div className="text-white font-medium text-sm">RLS Enforced</div>
                 <div className="text-[#FF4500] font-mono text-[9px] uppercase tracking-widest mt-1">Strict Isolation</div>
               </div>
             </div>
          </BentoCard>

          {/* System Status */}
          <BentoCard className="md:col-span-3 md:row-span-1" title="Active Nodes" icon={Database}>
            <div className="flex items-center justify-between h-full w-full">
              <div className="flex gap-12 w-full justify-start pl-2">
                 
                 <div>
                   <div className="text-[10px] font-mono text-white/40 mb-2 tracking-widest flex items-center gap-2">
                     INDEXED_DB {isFetching && <span className="w-1.5 h-1.5 rounded-full bg-[#00FFCC] animate-ping" />}
                   </div>
                   <div className="text-white text-sm font-medium flex items-center gap-2">
                     <span className="w-1.5 h-1.5 rounded-full bg-[#00FFCC] shadow-[0_0_8px_rgba(0,255,204,0.6)]"></span>
                     Hydrated
                   </div>
                 </div>
                 
                 <div className={`transition-all duration-300 rounded p-2 -m-2 ${isSupabasePulsing ? 'shadow-[0_0_15px_rgba(176,38,255,0.6)] border border-[#B026FF]/50 bg-[#B026FF]/10' : 'border border-transparent'}`}>
                   <div className="text-[10px] font-mono text-white/40 mb-2 tracking-widest">SUPABASE</div>
                   <div className="text-white text-sm font-medium flex items-center gap-2">
                     <span className={`w-1.5 h-1.5 rounded-full bg-[#B026FF] shadow-[0_0_8px_rgba(176,38,255,0.6)] ${isSupabasePulsing ? 'animate-ping' : ''}`}></span>
                     {isSupabasePulsing ? 'Receiving...' : 'Listening'}
                   </div>
                 </div>
                 
                 <div>
                   <div className="text-[10px] font-mono text-white/40 mb-2 tracking-widest">N8N_OLLAMA</div>
                   <div className="text-white text-sm font-medium flex items-center gap-2">
                     <span className={`w-1.5 h-1.5 rounded-full ${telemetry.ollamaStatus === 'online' ? 'bg-[#FF4500] shadow-[0_0_8px_rgba(255,69,0,0.6)] animate-pulse' : 'bg-muted-foreground'}`}></span>
                     {telemetry.ollamaStatus === 'online' ? 'Online' : 'Offline'}
                   </div>
                 </div>
                 
              </div>
            </div>
          </BentoCard>

        </div>
      </main>
    </div>
  );
}
