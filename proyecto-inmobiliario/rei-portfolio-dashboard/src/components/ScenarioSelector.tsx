import { useDashboardStore } from '../store/useDashboardStore';
import type { ScenarioType } from '../models/types';
import { Button } from './ui/button';
import { TrendingUp, TrendingDown, Minus, Settings2 } from 'lucide-react';
import { cn } from '../lib/utils';

export const ScenarioSelector = () => {
  const { activeScenario, setActiveScenario } = useDashboardStore();

  const scenarios: { type: ScenarioType | 'Custom', icon: any, activeColor: string, hoverColor: string, textColor: string }[] = [
    { type: 'Optimistic', icon: TrendingUp, activeColor: 'bg-emerald-500/20 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.2)]', hoverColor: 'hover:bg-emerald-500/10 hover:border-emerald-500/30', textColor: 'text-emerald-400' },
    { type: 'Base', icon: Minus, activeColor: 'bg-blue-500/20 border-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.2)]', hoverColor: 'hover:bg-blue-500/10 hover:border-blue-500/30', textColor: 'text-blue-400' },
    { type: 'Pessimistic', icon: TrendingDown, activeColor: 'bg-rose-500/20 border-rose-500/50 shadow-[0_0_15px_rgba(244,63,94,0.2)]', hoverColor: 'hover:bg-rose-500/10 hover:border-rose-500/30', textColor: 'text-rose-400' },
    { type: 'Custom', icon: Settings2, activeColor: 'bg-purple-500/20 border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.2)]', hoverColor: 'hover:bg-purple-500/10 hover:border-purple-500/30', textColor: 'text-purple-400' }
  ];

  return (
    <div className="flex flex-wrap gap-3">
      {scenarios.map(({ type, icon: Icon, activeColor, hoverColor, textColor }) => {
        const isActive = activeScenario === type;
        
        return (
          <Button
            key={type}
            onClick={() => setActiveScenario(type)}
            className={cn(
              "transition-all duration-300 border backdrop-blur-md rounded-xl px-4 py-5 flex items-center gap-2 font-medium tracking-wide",
              isActive 
                ? `${activeColor} ${textColor}`
                : `bg-[#161c28]/60 border-slate-700/50 text-slate-400 ${hoverColor} hover:text-slate-200 shadow-sm`
            )}
          >
            <Icon size={18} className={isActive ? "animate-pulse" : ""} />
            {type}
          </Button>
        );
      })}
    </div>
  );
};

