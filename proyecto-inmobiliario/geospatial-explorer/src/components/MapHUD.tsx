import React from 'react';
import { useMapStore } from '../store/useMapStore';
import { MapPin, TrendingUp, DollarSign } from 'lucide-react';

export function MapHUD() {
  const { viewMode, setViewMode } = useMapStore();

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 hidden md:flex items-center p-1 bg-slate-900/80 backdrop-blur-xl border border-slate-700/50 rounded-xl shadow-2xl">
      <button
        onClick={() => setViewMode('pins')}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
          viewMode === 'pins' 
            ? 'bg-blue-600/20 text-blue-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]' 
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
        }`}
      >
        <MapPin size={16} />
        Pines
      </button>

      <button
        onClick={() => setViewMode('heatmap-yield')}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
          viewMode === 'heatmap-yield' 
            ? 'bg-emerald-600/20 text-emerald-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]' 
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
        }`}
      >
        <TrendingUp size={16} />
        Heatmap (Yield)
      </button>

      <button
        onClick={() => setViewMode('heatmap-price')}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
          viewMode === 'heatmap-price' 
            ? 'bg-rose-600/20 text-rose-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]' 
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
        }`}
      >
        <DollarSign size={16} />
        Heatmap (€/m²)
      </button>
    </div>
  );
}
