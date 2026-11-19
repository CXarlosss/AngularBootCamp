import React from 'react';
import type { MortgageUrlParams } from '../hooks/useMortgageParams';

interface MortgageControlsProps {
  params: MortgageUrlParams;
  setParams: (params: Partial<MortgageUrlParams>) => void;
  constraints: {
    minPrice: number;
    maxPrice: number;
    minYears: number;
    maxYears: number;
    minInterestRate: number;
    maxInterestRate: number;
  };
}

export function MortgageControls({ params, setParams, constraints }: MortgageControlsProps) {
  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setParams({ price: Number(e.target.value) });
  };

  const handleDownPaymentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setParams({ downPayment: Number(e.target.value) });
  };

  const handleYearsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setParams({ years: Number(e.target.value) });
  };

  const handleInterestRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setParams({ interestRate: Number(e.target.value) });
  };

  const presetYears = [15, 20, 25, 30];

  return (
    <div className="flex flex-col space-y-6 bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-lg">
      <h3 className="text-lg font-semibold text-slate-100 border-b border-slate-800 pb-2">Condiciones de Hipoteca</h3>
      
      {/* Price Control */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">Precio del Inmueble</label>
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
            <input 
              type="number" 
              className="bg-transparent text-right text-emerald-400 font-bold outline-none w-24"
              value={params.price}
              onChange={handlePriceChange}
              min={constraints.minPrice}
              max={constraints.maxPrice}
              step={5000}
            />
            <span className="text-slate-500 ml-1">€</span>
          </div>
        </div>
        <input 
          type="range" 
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          min={constraints.minPrice}
          max={1000000}
          step={5000}
          value={params.price}
          onChange={handlePriceChange}
        />
      </div>

      {/* Down Payment Control */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">Entrada Aportada</label>
          <div className="flex items-center gap-3">
            <div className="text-xs text-slate-500 font-medium">
              {params.price > 0 ? Math.round((params.downPayment / params.price) * 100) : 0}%
            </div>
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
              <input 
                type="number" 
                className="bg-transparent text-right text-emerald-400 font-bold outline-none w-24"
                value={params.downPayment}
                onChange={handleDownPaymentChange}
                min={0}
                max={params.price}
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
          max={params.price}
          step={1000}
          value={params.downPayment}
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
              value={params.years}
              onChange={handleYearsChange}
              min={constraints.minYears}
              max={constraints.maxYears}
              step={1}
            />
            <span className="text-slate-500 ml-1">años</span>
          </div>
        </div>
        <input 
          type="range" 
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          min={constraints.minYears}
          max={constraints.maxYears}
          step={5}
          value={params.years}
          onChange={handleYearsChange}
        />
        <div className="flex justify-between gap-2 pt-2">
          {presetYears.map(year => (
            <button
              key={year}
              onClick={() => setParams({ years: year })}
              className={`flex-1 py-1 text-xs font-medium rounded border transition-colors ${
                params.years === year 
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
              value={params.interestRate}
              onChange={handleInterestRateChange}
              min={constraints.minInterestRate}
              max={constraints.maxInterestRate}
              step={0.05}
            />
            <span className="text-slate-500 ml-1">%</span>
          </div>
        </div>
        <input 
          type="range" 
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          min={constraints.minInterestRate}
          max={constraints.maxInterestRate}
          step={0.05}
          value={params.interestRate}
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
                value={params.monthlyRent}
                onChange={(e) => setParams({ monthlyRent: Number(e.target.value) })}
                min={constraints.minRent}
                max={constraints.maxRent}
                step={50}
              />
              <span className="text-slate-500 ml-1">€</span>
            </div>
          </div>
          <input 
            type="range" 
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            min={0}
            max={5000}
            step={50}
            value={params.monthlyRent}
            onChange={(e) => setParams({ monthlyRent: Number(e.target.value) })}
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
                value={params.operatingExpensesPercent}
                onChange={(e) => setParams({ operatingExpensesPercent: Number(e.target.value) })}
                min={constraints.minPercent}
                max={constraints.maxPercent}
                step={1}
              />
              <span className="text-slate-500 ml-1">%</span>
            </div>
          </div>
          <input 
            type="range" 
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            min={0}
            max={50}
            step={1}
            value={params.operatingExpensesPercent}
            onChange={(e) => setParams({ operatingExpensesPercent: Number(e.target.value) })}
          />
        </div>

        {/* Vacancy */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-slate-300">Tasa de Vacancia</label>
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
              <input 
                type="number" 
                className="bg-transparent text-right text-emerald-400 font-bold outline-none w-16"
                value={params.vacancyRatePercent}
                onChange={(e) => setParams({ vacancyRatePercent: Number(e.target.value) })}
                min={constraints.minPercent}
                max={constraints.maxPercent}
                step={1}
              />
              <span className="text-slate-500 ml-1">%</span>
            </div>
          </div>
          <input 
            type="range" 
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            min={0}
            max={20}
            step={1}
            value={params.vacancyRatePercent}
            onChange={(e) => setParams({ vacancyRatePercent: Number(e.target.value) })}
          />
        </div>
        
        {/* Horizon */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-slate-300">Horizonte Inversión</label>
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
              <input 
                type="number" 
                className="bg-transparent text-right text-emerald-400 font-bold outline-none w-16"
                value={params.holdingPeriodYears}
                onChange={(e) => setParams({ holdingPeriodYears: Number(e.target.value) })}
                min={constraints.minHoldingYears}
                max={constraints.maxHoldingYears}
                step={1}
              />
              <span className="text-slate-500 ml-1">años</span>
            </div>
          </div>
        </div>

        {/* Discount Rate (WACC) */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-slate-300">Tasa de Descuento (WACC)</label>
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
              <input 
                type="number" 
                className="bg-transparent text-right text-emerald-400 font-bold outline-none w-16"
                value={params.discountRate}
                onChange={(e) => setParams({ discountRate: Number(e.target.value) })}
                min={constraints.minPercent}
                max={constraints.maxPercent}
                step={0.5}
              />
              <span className="text-slate-500 ml-1">%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
