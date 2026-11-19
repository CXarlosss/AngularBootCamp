import { useRef } from 'react';
import { useMortgageStore } from '../store/useMortgageStore';
import * as htmlToImage from 'html-to-image';
import { ImageDown, Save, XCircle } from 'lucide-react';

export function SummaryCard() {
  const { result, scenarioA, saveScenarioA, clearScenarioA } = useMortgageStore();
  const summaryRef = useRef<HTMLDivElement>(null);

  if (!result) return null;

  const exportPNG = async () => {
    if (summaryRef.current) {
      try {
        const dataUrl = await htmlToImage.toPng(summaryRef.current, { backgroundColor: '#ffffff' });
        const link = document.createElement('a');
        link.download = 'resumen_hipoteca.png';
        link.href = dataUrl;
        link.click();
      } catch (err) {
        console.error('Error al exportar PNG:', err);
      }
    }
  };

  const renderComparison = (current: number, previous: number | undefined) => {
    if (previous === undefined) return null;
    const diff = current - previous;
    if (diff === 0) return null;
    
    return (
      <span className={`text-xs ml-2 font-medium px-1.5 py-0.5 rounded ${diff < 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
        {diff > 0 ? '+' : ''}{diff.toLocaleString(undefined, { maximumFractionDigits: 0 })} €
      </span>
    );
  };

  const diffMonths = scenarioA ? scenarioA.monthsSaved - result.monthsSaved : 0;

  return (
    <div className="space-y-4">
      <div 
        ref={summaryRef}
        className="bg-accent text-accent-foreground p-6 rounded-xl shadow-lg border border-transparent"
      >
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="text-sm font-medium opacity-90 mb-1">Cuota Mensual (Base)</h3>
            <p className="text-4xl font-bold flex items-center">
              {result.monthlyPayment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
              {scenarioA && renderComparison(result.monthlyPayment, scenarioA.monthlyPayment)}
            </p>
          </div>
          
          {!scenarioA ? (
            <button onClick={saveScenarioA} className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded text-xs flex items-center gap-1 transition-colors">
              <Save size={14} /> Guardar Escenario A
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded text-xs">
              <span className="font-semibold">Comparando con A</span>
              <button onClick={clearScenarioA} className="hover:text-red-300 ml-1"><XCircle size={14} /></button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-y-6 gap-x-4">
          <div>
            <p className="text-sm opacity-80 mb-1">Importe Préstamo</p>
            <p className="font-semibold text-lg flex items-center">
              {result.loanAmount.toLocaleString()} €
              {scenarioA && renderComparison(result.loanAmount, scenarioA.loanAmount)}
            </p>
          </div>
          <div>
            <p className="text-sm opacity-80 mb-1">Total Intereses</p>
            <p className="font-semibold text-lg flex items-center">
              {result.totalInterest.toLocaleString(undefined, { maximumFractionDigits: 0 })} €
              {scenarioA && renderComparison(result.totalInterest, scenarioA.totalInterest)}
            </p>
          </div>
          <div>
            <p className="text-sm opacity-80 mb-1">Coste Operación (Total)</p>
            <p className="font-semibold text-lg flex items-center">
              {result.totalCostReal.toLocaleString(undefined, { maximumFractionDigits: 0 })} €
              {scenarioA && renderComparison(result.totalCostReal, scenarioA.totalCostReal)}
            </p>
          </div>
          <div>
            <p className="text-sm opacity-80 mb-1">Ahorro Plazo (Amort. Extra)</p>
            <p className="font-semibold text-lg flex items-center">
              {result.monthsSaved > 0 ? `${result.monthsSaved} meses` : 'Ninguno'}
              {scenarioA && diffMonths !== 0 && (
                 <span className={`text-xs ml-2 font-medium px-1.5 py-0.5 rounded ${diffMonths < 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {diffMonths < 0 ? `+${Math.abs(diffMonths)}m` : `-${diffMonths}m`}
                 </span>
              )}
            </p>
          </div>
        </div>
      </div>

      <button 
        onClick={exportPNG}
        className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-3 rounded-md transition-colors font-medium shadow-sm"
      >
        <ImageDown size={18} /> Descargar Resumen como PNG
      </button>
    </div>
  );
}
