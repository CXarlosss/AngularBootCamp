import { useDashboardStore } from '../store/useDashboardStore';
import type { MacroScenario, ScenarioType } from '../models/types';

const scenarioConfigs: Record<Exclude<ScenarioType, 'Custom'>, MacroScenario> = {
  Optimistic: { type: 'Optimistic', inflationRate: 3.5, vacancyModifier: -2, rentIncrease: 5, expenseIncrease: 2, mortgageInterestRate: 2.5 },
  Base: { type: 'Base', inflationRate: 2.5, vacancyModifier: 0, rentIncrease: 3, expenseIncrease: 3, mortgageInterestRate: 3.5 },
  Pessimistic: { type: 'Pessimistic', inflationRate: 1.5, vacancyModifier: 3, rentIncrease: 1, expenseIncrease: 4, mortgageInterestRate: 5.0 },
};

export const getActiveScenarioConfig = (activeScenario: ScenarioType | 'Custom', customScenario: MacroScenario): MacroScenario => {
  if (activeScenario === 'Custom') return customScenario;
  return scenarioConfigs[activeScenario as keyof typeof scenarioConfigs];
};

export const ScenarioParameters = () => {
  const { activeScenario, customScenario, setCustomScenario } = useDashboardStore();
  const scenario = getActiveScenarioConfig(activeScenario, customScenario);
  
  const isCustom = activeScenario === 'Custom';

  const handleSliderChange = (key: keyof MacroScenario, value: number) => {
    if (!isCustom) return;
    setCustomScenario({ [key]: value });
  };

  return (
    <div className="glass rounded-xl p-6 transition-all border-slate-700/50 hover:border-emerald-500/30 flex flex-col h-full bg-slate-900/60 shadow-xl shadow-black/20">
      <h3 className="text-xs font-bold tracking-widest text-slate-300 uppercase mb-4 flex justify-between items-center">
        Scenario Parameters
        {isCustom && <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-1 rounded">Editing...</span>}
      </h3>
      
      <div className="space-y-5 flex-1 flex flex-col justify-center">
        
        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-slate-400 text-xs font-medium">Inflation Rate</span>
            <span className="font-bold text-sm text-slate-200">{scenario.inflationRate}%</span>
          </div>
          {isCustom && (
            <input 
              type="range" min="0" max="10" step="0.1" 
              value={scenario.inflationRate} 
              onChange={(e) => handleSliderChange('inflationRate', Number(e.target.value))}
              className="w-full accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-slate-400 text-xs font-medium">Vacancy Modifier</span>
            <span className="font-bold text-sm text-slate-200">{scenario.vacancyModifier > 0 ? '+' : ''}{scenario.vacancyModifier}%</span>
          </div>
          {isCustom && (
            <input 
              type="range" min="-10" max="10" step="1" 
              value={scenario.vacancyModifier} 
              onChange={(e) => handleSliderChange('vacancyModifier', Number(e.target.value))}
              className="w-full accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-slate-400 text-xs font-medium">Annual Rent Increase</span>
            <span className="font-bold text-sm text-slate-200">{scenario.rentIncrease}%</span>
          </div>
          {isCustom && (
            <input 
              type="range" min="0" max="15" step="0.5" 
              value={scenario.rentIncrease} 
              onChange={(e) => handleSliderChange('rentIncrease', Number(e.target.value))}
              className="w-full accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-slate-400 text-xs font-medium">Annual Expense Increase</span>
            <span className="font-bold text-sm text-slate-200">{scenario.expenseIncrease}%</span>
          </div>
          {isCustom && (
            <input 
              type="range" min="0" max="15" step="0.5" 
              value={scenario.expenseIncrease} 
              onChange={(e) => handleSliderChange('expenseIncrease', Number(e.target.value))}
              className="w-full accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

        <div className="space-y-1 pt-2 border-t border-slate-700/50">
          <div className="flex justify-between items-center">
            <span className="text-slate-400 text-xs font-medium">Mortgage Interest Rate</span>
            <span className="font-bold text-sm text-emerald-400">{scenario.mortgageInterestRate}%</span>
          </div>
          {isCustom && (
            <input 
              type="range" min="0" max="12" step="0.1" 
              value={scenario.mortgageInterestRate} 
              onChange={(e) => handleSliderChange('mortgageInterestRate', Number(e.target.value))}
              className="w-full accent-primary h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
          )}
        </div>

      </div>
    </div>
  );
};
