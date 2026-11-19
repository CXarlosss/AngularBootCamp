import { useMortgageStore } from '../store/useMortgageStore';
import { ChevronDown, ChevronUp } from 'lucide-react';
  
export function MortgageForm() {
  const { params, setParams, setExpenses } = useMortgageStore();
  const [showAdvancedExpenses, setShowAdvancedExpenses] = useState(false);
    const { name, value } = e.target;
    setParams({ [name]: parseFloat(value) || 0 });
  };

  const handleExpenseChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setExpenses({ [name]: parseFloat(value) || 0 });
  };

  };

  const totalExpenses = Object.values(params.closingCosts || {}).reduce((a, b) => (a || 0) + (b || 0), 0);

  return (
    <div className="bg-card text-card-foreground p-6 rounded-xl shadow-sm border border-border">
      <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
        Parámetros Principales
      </h2>

      <div className="space-y-6">
        {/* Precio */}
        <div>
          <div className="flex justify-between mb-2 items-center">
            <label className="text-sm font-medium text-secondary">Precio de la propiedad</label>
            <div className="flex items-center gap-2">
              <input 
                type="number" name="propertyPrice" min="50000" max="2000000" step="5000"
                value={params.propertyPrice} onChange={handleChange} 
                className="font-semibold text-right w-28 p-1 border border-border rounded bg-background"
              />
              <span className="font-semibold">€</span>
            </div>
          </div>
          <input 
            type="range" name="propertyPrice" min="50000" max="2000000" step="5000" 
            value={params.propertyPrice} onChange={handleChange} className="w-full accent-accent mt-2"
          />
        </div>

        {/* Entrada */}
        <div>
          <div className="flex justify-between mb-2 items-center">
            <label className="text-sm font-medium text-secondary">Entrada aportada</label>
            <div className="flex items-center gap-2">
              <input 
                type="number" name="downPayment" min="0" max={params.propertyPrice} step="1000"
                value={params.downPayment} onChange={handleChange} 
                className="font-semibold text-right w-28 p-1 border border-border rounded bg-background"
              />
              <span className="font-semibold">€</span>
              <span className="text-sm text-muted-foreground ml-1">
                ({(params.downPayment / params.propertyPrice * 100).toFixed(1)}%)
              </span>
            </div>
          </div>
          <input 
            type="range" name="downPayment" min="0" max={params.propertyPrice} step="1000" 
            value={params.downPayment} onChange={handleChange} className="w-full accent-accent mt-2"
          />
        </div>

        {/* Plazo */}
        <div>
          <div className="flex justify-between mb-2 items-center">
            <label className="text-sm font-medium text-secondary">Plazo de amortización</label>
            <div className="flex items-center gap-2">
              <input 
                type="number" name="years" min="5" max="40" step="1"
                value={params.years} onChange={handleChange} 
                className="font-semibold text-right w-20 p-1 border border-border rounded bg-background"
              />
              <span className="font-semibold">años</span>
            </div>
          </div>
          <input 
            type="range" name="years" min="5" max="40" step="1" 
            value={params.years} onChange={handleChange} className="w-full accent-accent mt-2"
          />
        </div>

        {/* Interés */}
        <div>
          <div className="flex justify-between mb-2 items-center">
            <label className="text-sm font-medium text-secondary">Tipo de interés anual (Fijo)</label>
            <div className="flex items-center gap-2">
              <input 
                type="number" name="annualInterestRate" min="0.1" max="10" step="0.1"
                value={params.annualInterestRate} onChange={handleChange} 
                className="font-semibold text-right w-20 p-1 border border-border rounded bg-background"
              />
              <span className="font-semibold">%</span>
            </div>
          </div>
          <input 
            type="range" name="annualInterestRate" min="0.1" max="10" step="0.1" 
            value={params.annualInterestRate} onChange={handleChange} className="w-full accent-accent mt-2"
          />
        </div>

        <hr className="border-border my-6" />

        {/* Gastos */}
        <div>
          <button 
            onClick={() => setShowAdvancedExpenses(!showAdvancedExpenses)}
            className="flex items-center justify-between w-full text-left font-semibold text-lg mb-2"
          >
            <span>Gastos e Impuestos ({totalExpenses.toLocaleString()} €)</span>
            {showAdvancedExpenses ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
          
          {showAdvancedExpenses && (
            <div className="space-y-3 mt-4 bg-muted/30 p-4 rounded-lg border border-border">
              <div className="grid grid-cols-2 gap-4 items-center">
                <label className="text-sm">ITP (%)</label>
                <input type="number" name="itpPercentage" value={params.closingCosts?.itpPercentage || 0} onChange={handleExpenseChange} className="p-2 rounded border border-border w-full" />
              </div>
              <div className="grid grid-cols-2 gap-4 items-center">
                <label className="text-sm">Notaría</label>
                <input type="number" name="notaryFixed" value={params.closingCosts?.notaryFixed || 0} onChange={handleExpenseChange} className="p-2 rounded border border-border w-full" />
              </div>
              <div className="grid grid-cols-2 gap-4 items-center">
                <label className="text-sm">Registro Propiedad</label>
                <input type="number" name="registryFixed" value={params.closingCosts?.registryFixed || 0} onChange={handleExpenseChange} className="p-2 rounded border border-border w-full" />
              </div>
              <div className="grid grid-cols-2 gap-4 items-center">
                <label className="text-sm">Tasación</label>
                <input type="number" name="appraisalFixed" value={params.closingCosts?.appraisalFixed || 0} onChange={handleExpenseChange} className="p-2 rounded border border-border w-full" />
              </div>
            </div>
          )}
        </div>

        </div>
      </div>
    </div>
  );
}
