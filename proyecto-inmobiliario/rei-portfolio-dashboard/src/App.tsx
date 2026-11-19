import { useEffect, useState, useMemo } from 'react';
import './index.css';
import * as Comlink from 'comlink';
import { useDashboardStore } from './store/useDashboardStore';
import { useUrlSync } from './hooks/useUrlSync';
import { usePortfolios } from './hooks/usePortfolios';
import { KPICards } from './components/KPICards';
import { ScenarioSelector } from './components/ScenarioSelector';
import { ScenarioParameters, getActiveScenarioConfig } from './components/ScenarioParameters';
import { ProjectionChart } from './components/ProjectionChart';
import { DashboardTable } from './components/DashboardTable';
import { DiversificationChart } from './components/DiversificationChart';
import { AddPropertyModal } from './components/AddPropertyModal';
import type { FinancialWorker } from './workers/financialWorker';
import type { ProjectionResult } from './models/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Plus, Bell, User } from 'lucide-react';

const worker = new Worker(new URL('./workers/financialWorker.ts', import.meta.url), { type: 'module' });
const workerAPI = Comlink.wrap<FinancialWorker>(worker);

function App() {
  useUrlSync();
  const { activeScenario, customScenario, cityFilter, assetTypeFilter, renovationCosts, setCityFilter, setAssetTypeFilter, setRenovationCost } = useDashboardStore();
  const [projectionData, setProjectionData] = useState<ProjectionResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [projectionYears, setProjectionYears] = useState<10 | 20 | 30>(10);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const { portfolios, loading, error, updateRenovationCost, addProperty, removeProperty } = usePortfolios();
  const portfolio = portfolios[0]; // For Phase 3, we just use the first portfolio
  const portfolioProperties = portfolio?.properties || [];

  const cities = useMemo(() => Array.from(new Set(portfolioProperties.map(p => p.property.city))).sort(), [portfolioProperties]);
  const assetTypes = useMemo(() => ['Residential'], []);

  useEffect(() => {
    const handler = async (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail && customEvent.detail.portfolioPropertyId && customEvent.detail.renovationCost !== undefined) {
        await updateRenovationCost(customEvent.detail.portfolioPropertyId, customEvent.detail.renovationCost);
      }
    };
    window.addEventListener('proptech-budget-update', handler);
    return () => window.removeEventListener('proptech-budget-update', handler);
  }, [updateRenovationCost]);

  const filteredProperties = useMemo(() => {
    return portfolioProperties.filter(item => {
      let match = true;
      if (cityFilter && cityFilter !== 'All' && item.property.city !== cityFilter) match = false;
      return match;
    });
  }, [cityFilter, portfolioProperties]);

  useEffect(() => {
    const calculate = async () => {
      if (!filteredProperties.length) return;
      setIsCalculating(true);
      const scenario = getActiveScenarioConfig(activeScenario, customScenario);
      // Offload to worker
      const result = await workerAPI.calculateProjections(filteredProperties, scenario);
      setProjectionData(result);
      setIsCalculating(false);
    };

    calculate();
  }, [activeScenario, customScenario, filteredProperties]);

  if (loading) return <div className="min-h-screen bg-slate-950 p-6 flex items-center justify-center text-slate-400">Loading portfolio...</div>;
  if (error) return <div className="min-h-screen bg-slate-950 p-6 flex items-center justify-center text-red-400">Error: {error}</div>;

  return (
    <div className="min-h-screen bg-[#111520] p-6 lg:p-8 font-sans">
      <div className="max-w-[1400px] mx-auto space-y-6">
        
        {/* Header Toolbar */}
        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-2">
          <div>
            <h1 className="text-2xl lg:text-3xl font-black tracking-wider text-white uppercase font-mono">
              Premium REI Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ScenarioSelector />

            <div className="w-[150px]">
              <Select value={cityFilter || 'All'} onValueChange={(val) => setCityFilter(val === 'All' ? null : val)}>
                <SelectTrigger className="bg-[#161c28] border-slate-700/60 text-slate-200 rounded-xl">
                  <SelectValue placeholder="Filter City" />
                </SelectTrigger>
                <SelectContent className="bg-[#161c28] border-slate-700 text-slate-200">
                  <SelectItem value="All">All Cities</SelectItem>
                  {cities.map((city) => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 px-4 rounded-xl flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(16,185,129,0.25)] text-sm"
            >
              <Plus size={16} className="stroke-[2.5]" />
              Add Asset
            </button>

            <div className="flex items-center gap-2 border-l border-slate-800 pl-3 ml-1 text-slate-400">
              <button className="p-2 rounded-xl bg-[#161c28] border border-slate-800 hover:text-white transition-colors">
                <Bell size={16} />
              </button>
              <button className="p-2 rounded-xl bg-[#161c28] border border-slate-800 hover:text-white transition-colors">
                <User size={16} />
              </button>
            </div>
          </div>
        </header>

        {isCalculating && <div className="text-sm text-emerald-400 animate-pulse">Recalculating projections...</div>}

        {/* Top Row: Projection (2/3) + KPIs (1/3) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          <div className="lg:col-span-2">
            {projectionData && <ProjectionChart 
              data={
                projectionYears === 10 ? projectionData.projections10Year : 
                projectionYears === 20 ? projectionData.projections20Year : 
                projectionData.projections30Year
              } 
              years={projectionYears} 
              setYears={setProjectionYears}
            />}
          </div>
          <div className="lg:col-span-1">
            <KPICards kpis={projectionData?.kpis || null} />
          </div>
        </section>

        {/* Bottom Row: Diversification (1/3) + Table (2/3) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-1 flex flex-col gap-6 h-full">
            <DiversificationChart properties={filteredProperties} />
            <div className="hidden lg:block">
               <ScenarioParameters />
            </div>
          </div>
          <div className="lg:col-span-2 h-full">
            <DashboardTable 
              data={filteredProperties} 
              cityFilter={cityFilter} 
              assetTypeFilter={assetTypeFilter} 
              onRemove={removeProperty}
            />
          </div>
        </section>
        
      </div>

      {portfolio && (
        <AddPropertyModal 
          portfolioId={portfolio.id}
          existingPropertyIds={portfolioProperties.map(p => p.propertyId)}
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onAdd={addProperty}
        />
      )}
    </div>
  );
}

export default App;
