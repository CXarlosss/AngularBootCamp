import React from 'react';
import { useSimulatorStore } from '../../../store/useSimulatorStore';
import { CLOSING_COSTS_BY_REGION } from '../../../../../shared/src/lib/mortgage-engine';

export function SimulatorControls() {
  const { mortgageInput, investmentAssumptions, setMortgageInput, setInvestmentAssumptions } = useSimulatorStore();

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMortgageInput({ propertyPrice: Number(e.target.value) });
  };

  const handleDownPaymentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMortgageInput({ downPayment: Number(e.target.value) });
  };

  const handleYearsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMortgageInput({ years: Number(e.target.value) });
  };

  const handleInterestRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMortgageInput({ annualInterestRate: Number(e.target.value) });
  };

  const presetYears = [15, 20, 25, 30];
  const regions = Object.keys(CLOSING_COSTS_BY_REGION);

  return (
    <div className="flex flex-col space-y-6 bg-[#0a0d14]/80 backdrop-blur-xl p-6 rounded-xl border border-slate-800 shadow-lg h-full overflow-y-auto custom-scrollbar">
      <h3 className="text-lg font-semibold text-slate-100 border-b border-slate-800 pb-2">Condiciones de Hipoteca</h3>
      
      {/* Selector de Región (ITP) */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">CC.AA. (ITP & Gastos)</label>
          <select 
            className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-emerald-400 font-medium outline-none"
            value={mortgageInput.region}
            onChange={(e) => setMortgageInput({ region: e.target.value })}
          >
            {regions.map(region => (
              <option key={region} value={region}>
                {region.replace(/_/g, ' ').toUpperCase()} ({CLOSING_COSTS_BY_REGION[region].itpRate * 100}%)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Price Control */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">Precio del Inmueble</label>
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
            <input 
              type="number" 
              className="bg-transparent text-right text-emerald-400 font-bold outline-none w-24"
              value={mortgageInput.propertyPrice}
              onChange={handlePriceChange}
              min={50000}
              max={2000000}
              step={5000}
            />
            <span className="text-slate-500 ml-1">€</span>
          </div>
        </div>
        <input 
          type="range" 
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          min={50000}
          max={2000000}
          step={5000}
          value={mortgageInput.propertyPrice}
          onChange={handlePriceChange}
        />
      </div>

      {/* Down Payment Control */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">Entrada Aportada</label>
          <div className="flex items-center gap-3">
            <div className="text-xs text-slate-500 font-medium">
              {mortgageInput.propertyPrice > 0 ? Math.round((mortgageInput.downPayment / mortgageInput.propertyPrice) * 100) : 0}%
            </div>
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
              <input 
                type="number" 
                className="bg-transparent text-right text-emerald-400 font-bold outline-none w-24"
                value={mortgageInput.downPayment}
                onChange={handleDownPaymentChange}
                min={0}
                max={mortgageInput.propertyPrice}
                step={1000}
              />
              <span className="text-slate-500 ml-1">€</span>
            </div>
          </div>
        </div>
        <input 
          type="range" 
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          min={0}
          max={mortgageInput.propertyPrice}
          step={1000}
          value={mortgageInput.downPayment}
          onChange={handleDownPaymentChange}
        />
      </div>

      {/* Years Control */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">Plazo de Amortización</label>
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
            <input 
              type="number" 
              className="bg-transparent text-right text-emerald-400 font-bold outline-none w-16"
              value={mortgageInput.years}
              onChange={handleYearsChange}
              min={5}
              max={40}
              step={1}
            />
            <span className="text-slate-500 ml-1">años</span>
          </div>
        </div>
        <input 
          type="range" 
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          min={5}
          max={40}
          step={1}
          value={mortgageInput.years}
          onChange={handleYearsChange}
        />
        <div className="flex justify-between gap-2 pt-2">
          {presetYears.map(year => (
            <button
              key={year}
              onClick={() => setMortgageInput({ years: year })}
              className={`flex-1 py-1 text-xs font-medium rounded border transition-colors ${
                mortgageInput.years === year 
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300' 
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {year} años
            </button>
          ))}
        </div>
      </div>

      {/* Interest Rate Control */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">Tipo de Interés Fijo</label>
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
            <input 
              type="number" 
              className="bg-transparent text-right text-emerald-400 font-bold outline-none w-16"
              value={mortgageInput.annualInterestRate}
              onChange={handleInterestRateChange}
              min={0}
              max={10}
              step={0.05}
            />
            <span className="text-slate-500 ml-1">%</span>
          </div>
        </div>
        <input 
          type="range" 
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          min={0}
          max={10}
          step={0.05}
          value={mortgageInput.annualInterestRate}
          onChange={handleInterestRateChange}
        />
      </div>
      
      {/* ------------------------------------------------------------- */}
      {/* Investment Assumptions */}
      <div className="pt-6 mt-6 border-t border-slate-800 space-y-6">
        <h3 className="text-lg font-semibold text-slate-100 border-b border-slate-800 pb-2">Hipótesis de Inversión</h3>
        
        {/* Rent Control */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-slate-300">Alquiler Mensual (Renta)</label>
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
              <input 
                type="number" 
                className="bg-transparent text-right text-emerald-400 font-bold outline-none w-20"
                value={investmentAssumptions.monthlyRent}
                onChange={(e) => setInvestmentAssumptions({ monthlyRent: Number(e.target.value) })}
                min={0}
                max={10000}
                step={50}
              />
              <span className="text-slate-500 ml-1">€</span>
            </div>
          </div>
          <input 
            type="range" 
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            min={0}
            max={10000}
            step={50}
            value={investmentAssumptions.monthlyRent}
            onChange={(e) => setInvestmentAssumptions({ monthlyRent: Number(e.target.value) })}
          />
        </div>

        {/* Operating Expenses */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-slate-300">Gastos Operativos (OPEX)</label>
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
              <input 
                type="number" 
                className="bg-transparent text-right text-emerald-400 font-bold outline-none w-16"
                value={investmentAssumptions.operatingExpensesPercent}
                onChange={(e) => setInvestmentAssumptions({ operatingExpensesPercent: Number(e.target.value) })}
                min={0}
                max={50}
                step={1}
              />
              <span className="text-slate-500 ml-1">%</span>
            </div>
          </div>
        </div>

        {/* Vacancy */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-slate-300">Tasa de Vacancia</label>
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
              <input 
                type="number" 
                className="bg-transparent text-right text-emerald-400 font-bold outline-none w-16"
                value={investmentAssumptions.vacancyRatePercent}
                onChange={(e) => setInvestmentAssumptions({ vacancyRatePercent: Number(e.target.value) })}
                min={0}
                max={20}
                step={1}
              />
              <span className="text-slate-500 ml-1">%</span>
            </div>
          </div>
        </div>
        
        {/* Horizon */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-slate-300">Horizonte Inversión</label>
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
              <input 
                type="number" 
                className="bg-transparent text-right text-emerald-400 font-bold outline-none w-16"
                value={investmentAssumptions.holdingPeriodYears}
                onChange={(e) => setInvestmentAssumptions({ holdingPeriodYears: Number(e.target.value) })}
                min={1}
                max={40}
                step={1}
              />
              <span className="text-slate-500 ml-1">años</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
