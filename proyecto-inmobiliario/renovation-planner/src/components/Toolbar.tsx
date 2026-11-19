import { usePlannerStore } from '../store/usePlannerStore';
import { Undo2, Redo2, RotateCcw, Landmark, Layers } from 'lucide-react';

export function Toolbar() {
  const { undo, redo, pastStates, futureStates } = usePlannerStore.temporal.getState();
  const reset = usePlannerStore(state => state.reset);
  const calculateMetrics = usePlannerStore(state => state.calculateMetrics);
  const activePropertyId = usePlannerStore(state => state.activePropertyId);

  const handleSyncMortgage = () => {
    const metrics = calculateMetrics();
    window.dispatchEvent(new CustomEvent('sync-mortgage-est', {
      detail: {
        addedPrice: metrics.totalCapex // We add it to the property price so 80% is financed
      }
    }));
    const btn = document.getElementById('btn-sync-mortgage');
    if (btn) {
      btn.classList.add('bg-blue-500/20', 'text-blue-400');
      setTimeout(() => btn.classList.remove('bg-blue-500/20', 'text-blue-400'), 1000);
    }
  };

  const handleUpdateCanvas = () => {
    if (!activePropertyId) return;
    const metrics = calculateMetrics();
    window.dispatchEvent(new CustomEvent('update-canvas-property', {
      detail: {
        id: activePropertyId,
        updates: {
          renovationCost: metrics.totalCapex,
          arv: metrics.arv
        }
      }
    }));
    const btn = document.getElementById('btn-update-canvas');
    if (btn) {
      btn.classList.add('bg-emerald-500/20', 'text-emerald-400');
      setTimeout(() => btn.classList.remove('bg-emerald-500/20', 'text-emerald-400'), 1000);
    }
  };

  return (
    <div className="h-16 bg-[#0f131c] border-b border-slate-800/80 flex items-center justify-between px-6 shadow-md z-20 relative">
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-black text-white tracking-wide font-mono">
          RENO<span className="text-emerald-500">PLANNER</span>
        </h1>
        <div className="ml-4 px-2.5 py-0.5 rounded-full bg-slate-800/80 border border-slate-700/50 flex items-center">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-2 animate-pulse"></div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Live</span>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        <button
          onClick={() => undo()}
          disabled={pastStates.length === 0}
          className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-lg disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          title="Undo"
        >
          <Undo2 size={18} />
        </button>
        <button
          onClick={() => redo()}
          disabled={futureStates.length === 0}
          className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-lg disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          title="Redo"
        >
          <Redo2 size={18} />
        </button>
        <div className="w-px h-6 bg-slate-700/50 mx-1"></div>
        <button
          id="btn-sync-mortgage"
          onClick={handleSyncMortgage}
          className="px-3 py-1.5 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700 rounded-lg transition-all flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
          title="Sumar CAPEX al coste de compra en Simulador Hipotecario"
        >
          <Landmark size={14} />
          <span>A Hipoteca</span>
        </button>
        <button
          id="btn-update-canvas"
          onClick={handleUpdateCanvas}
          className="px-3 py-1.5 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700 rounded-lg transition-all flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
          title="Actualizar Reforma y ARV en el Canvas Comparator"
        >
          <Layers size={14} />
          <span>Al Canvas</span>
        </button>
        <div className="w-px h-6 bg-slate-700/50 mx-1"></div>
        <button
          onClick={() => {
            if (window.confirm('Are you sure you want to reset the project?')) {
              reset();
            }
          }}
          className="px-3 py-1.5 text-red-400/80 hover:text-red-400 hover:bg-red-950/30 border border-transparent hover:border-red-900/50 rounded-lg transition-all flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
        >
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
