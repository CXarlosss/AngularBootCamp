import { usePlannerStore, CATALOG } from '../store/usePlannerStore';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { TrendingUp, FileText, ArrowRight, Hammer, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';

export function BudgetPanel({ mobileOpen = false }: { mobileOpen?: boolean }) {
  const rooms = usePlannerStore((state) => state.rooms);
  const targetQuality = usePlannerStore((state) => state.targetQuality);
  const setTargetQuality = usePlannerStore((state) => state.setTargetQuality);
  const calculateMetrics = usePlannerStore((state) => state.calculateMetrics);
  const metrics = calculateMetrics();

  // Calculate costs
  let totalLabor = 0;
  let totalMaterials = 0;

  rooms.forEach(room => {
    totalLabor += room.baseLaborCost;
    room.items.forEach(item => {
      const catalogItem = CATALOG.find(c => c.id === item.catalogItemId);
      if (!catalogItem) return;

      const itemCost = catalogItem.costType === 'per_sqm' ? catalogItem.cost * room.sqm : catalogItem.cost;
      
      if (catalogItem.category === 'material') {
        totalMaterials += itemCost;
      } else {
        totalLabor += itemCost;
      }
    });
  });

  const subtotal = totalLabor + totalMaterials;
  const iva = subtotal * 0.21;
  const total = subtotal + iva;

  const laborPercent = subtotal > 0 ? (totalLabor / subtotal) * 100 : 0;
  const materialPercent = subtotal > 0 ? (totalMaterials / subtotal) * 100 : 0;

  const handleExportPDF = async () => {
    const element = document.getElementById('budget-summary');
    if (!element) return;
    element.style.backgroundColor = '#161c28';
    const canvas = await html2canvas(element, { scale: 2, backgroundColor: '#161c28' });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    // Añadir Header
    pdf.setFontSize(16);
    pdf.setTextColor(40, 40, 40);
    pdf.text('Renovation Budget Estimate', 10, 15);
    pdf.setFontSize(10);
    pdf.setTextColor(100, 100, 100);
    pdf.text(`PropTech Suite · Generated on: ${new Date().toLocaleDateString()}`, 10, 22);
    
    // Línea separadora
    pdf.setDrawColor(200, 200, 200);
    pdf.line(10, 25, 200, 25);

    const pdfWidth = pdf.internal.pageSize.getWidth() - 20; // 10mm margin on each side
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    pdf.addImage(imgData, 'PNG', 10, 30, pdfWidth, pdfHeight);
    pdf.save('renovation_budget.pdf');
    element.style.backgroundColor = '';
  };

  const handleSync = () => {
    const activeId = usePlannerStore.getState().activePropertyId;
    const urlParams = new URLSearchParams(window.location.search);
    const portfolioPropertyId = urlParams.get('portfolioPropertyId');
    
    if (activeId || portfolioPropertyId) {
      window.dispatchEvent(new CustomEvent('proptech-budget-update', {
        detail: {
          propertyId: activeId,
          portfolioPropertyId: portfolioPropertyId,
          renovationCost: total
        }
      }));
      // Visual feedback
      const btn = document.getElementById('btn-sync');
      if (btn) {
        const originalText = btn.innerHTML;
        btn.innerHTML = '<span class="flex items-center gap-2 justify-center"><CheckCircle2 size={16}/> Synced!</span>';
        btn.classList.add('bg-emerald-500', 'text-slate-900', 'border-emerald-500');
        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.classList.remove('bg-emerald-500', 'text-slate-900', 'border-emerald-500');
        }, 2000);
      }
    }
  };

  return (
    <div className={cn(
      "w-80 h-full bg-[#161c28]/95 backdrop-blur-xl border-l border-slate-700/50 flex flex-col shadow-[-10px_0_30px_rgba(0,0,0,0.2)] z-30 lg:z-10 transition-transform duration-300 ease-in-out",
      "absolute lg:relative right-0",
      mobileOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
    )}>
      <div className="p-5 border-b border-slate-700/50">
        <h2 className="text-xl font-black text-white tracking-wide uppercase font-mono">Analytics</h2>
        <p className="text-[11px] text-slate-400 uppercase tracking-widest mt-1 font-semibold">Live Budget & ROI</p>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6" id="budget-summary">
        
        {/* Quality Selector */}
        <div className="bg-[#111520] p-1 rounded-lg border border-slate-700/50 flex">
          <button 
            onClick={() => setTargetQuality('standard')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              targetQuality === 'standard' 
                ? 'bg-blue-600/30 text-blue-400 shadow-sm' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Standard
          </button>
          <button 
            onClick={() => setTargetQuality('premium')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              targetQuality === 'premium' 
                ? 'bg-emerald-600/30 text-emerald-400 shadow-sm' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Premium
          </button>
          <button 
            onClick={() => setTargetQuality('luxury')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              targetQuality === 'luxury' 
                ? 'bg-purple-600/30 text-purple-400 shadow-sm' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Luxury
          </button>
        </div>

        {/* Total Budget KPI Card */}
        <div className="rounded-2xl border border-emerald-500/30 bg-[#111520]/80 relative overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.35)] shadow-emerald-950/20 p-4">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none -mr-10 -mt-10" />
          <h3 className="text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase font-mono mb-2">Total Budget</h3>
          <div className="text-3xl font-extrabold text-white tracking-tight">
            ${total.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          
          {/* Progress Bars */}
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-[10px] uppercase font-bold text-slate-400">
              <span>Materials</span>
              <span>{Math.round(materialPercent)}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${materialPercent}%` }} />
            </div>
            <div className="flex justify-between text-[10px] uppercase font-bold text-slate-400 mt-2">
              <span>Labor</span>
              <span>{Math.round(laborPercent)}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${laborPercent}%` }} />
            </div>
          </div>
        </div>

        {/* Post-Renovation ARV Card */}
        <div className="rounded-2xl border border-indigo-500/30 bg-[#111520]/80 relative overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.35)] shadow-indigo-950/20 p-4">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none -mr-10 -mt-10" />
          <h3 className="text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase font-mono mb-2">Post-Reno ARV</h3>
          <div className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
            ${metrics.arv.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <div className="flex justify-between items-end mt-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">
              <TrendingUp size={12} />
              +${(metrics.arv - (metrics.arv - (metrics.totalCapex * (targetQuality === 'luxury' ? 2.0 : targetQuality === 'premium' ? 1.5 : 1.2)))).toLocaleString(undefined, { maximumFractionDigits: 0 })} Value
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase text-slate-500 font-bold mb-0.5">Payback</p>
              <p className="text-sm font-bold text-slate-300">{metrics.paybackPeriod > 0 ? metrics.paybackPeriod.toFixed(1) + ' Yrs' : 'N/A'}</p>
            </div>
          </div>
        </div>

        <div className="pt-2">
          <h4 className="text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase font-mono mb-3">Room Breakdown</h4>
          <div className="space-y-3">
            {rooms.map(room => {
              let roomTotal = room.baseLaborCost;
              room.items.forEach(item => {
                const catalogItem = CATALOG.find(c => c.id === item.catalogItemId);
                if (catalogItem) {
                  roomTotal += catalogItem.costType === 'per_sqm' ? catalogItem.cost * room.sqm : catalogItem.cost;
                }
              });
              if (roomTotal === 0) return null;

              return (
                <div key={room.id} className="flex justify-between items-center text-sm border-b border-slate-700/30 pb-2">
                  <span className="text-slate-300 font-medium">{room.name}</span>
                  <span className="font-bold text-white">${roomTotal.toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-5 bg-[#111520] border-t border-slate-700/50 space-y-3">
        <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">
          <span>Subtotal</span>
          <span>${subtotal.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-slate-500 mb-4">
          <span>Tax (21%)</span>
          <span>${iva.toLocaleString()}</span>
        </div>
        
        <button 
          id="btn-sync"
          onClick={handleSync}
          className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_0_15px_rgba(16,185,129,0.25)] text-sm"
        >
          <ArrowRight size={16} className="stroke-[2.5]" />
          Sync to Dashboard
        </button>
        <button 
          onClick={handleExportPDF}
          className="w-full bg-[#161c28] hover:bg-slate-800 text-slate-300 border border-slate-700 font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all text-sm"
        >
          <FileText size={16} />
          Export PDF
        </button>
      </div>
    </div>
  );
}
