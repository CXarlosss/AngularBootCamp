import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobalSuiteStore } from '../../store/useGlobalSuiteStore';
import { 
  Calculator, 
  Layers, 
  Activity, 
  Map as MapIcon, 
  Hammer, 
  ArrowRight,
  Database,
  Cpu,
  Code,
  Sparkles,
  ArrowRightCircle,
  Home,
  PiggyBank,
  TrendingUp,
  Layout
} from 'lucide-react';
import { api } from '../../../../shared/src/lib/apiClient';

const MODULES = [
  // {
  //   id: 'geo',
  //   title: 'Geo Explorer',
  //   icon: MapIcon,
  //   color: 'text-rose-400',
  //   bg: 'bg-rose-500/10',
  //   border: 'border-rose-500/20',
  //   glow: 'group-hover:shadow-[0_0_30px_rgba(244,63,94,0.15)]',
  //   desc: 'Descubrimiento visual. Mapa interactivo con clustering avanzado y zonas de calor para encontrar la oportunidad perfecta.',
  //   tech: ['MapLibre GL', 'Supercluster', 'GeoJSON Data'],
  //   path: '/geo',
  //   query: ''
  // },
  {
    id: 'comparator',
    title: 'Comparador Canvas',
    icon: Layers,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
    glow: 'group-hover:shadow-[0_0_30px_rgba(16,185,129,0.15)]',
    desc: 'Comparación paralela. Lienzo infinito interactivo para enfrentar propiedades cara a cara con soporte drag & drop.',
    tech: ['React-Konva', 'Zustand Persist', 'Drag & Drop WebGL'],
    path: '/comparator',
    query: '?left=prop-ch-01&right=prop-sa-02'
  },
  {
    id: 'mortgage',
    title: 'Simulador Hipoteca',
    icon: Calculator,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
    glow: 'group-hover:shadow-[0_0_30px_rgba(59,130,246,0.15)]',
    desc: 'Financiación. Análisis financiero con cuadro de amortización interactivo integrado con el motor compartido.',
    tech: ['Recharts', 'Cálculo Francés', 'URL Params sync'],
    path: '/mortgage',
    query: '?price=450000&downPayment=90000&years=25'
  },
  {
    id: 'planner',
    title: 'Renovation Planner',
    icon: Hammer,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
    glow: 'group-hover:shadow-[0_0_30px_rgba(245,158,11,0.15)]',
    desc: 'Presupuestación. Calculadora visual arrastrando partidas de obra a las habitaciones reales del inmueble.',
    tech: ['@dnd-kit', 'Command Pattern', 'PDF Export'],
    path: '/planner',
    query: '?propertyId=prop-ch-01'
  },
  {
    id: 'rei',
    title: 'REI Dashboard',
    icon: Activity,
    color: 'text-indigo-400',
    bg: 'bg-indigo-500/10',
    border: 'border-indigo-500/20',
    glow: 'group-hover:shadow-[0_0_30px_rgba(99,102,241,0.15)]',
    desc: 'Análisis global. Panel de mandos con simulaciones financieras a 30 años recalculadas mediante Web Workers.',
    tech: ['Web Workers', 'TanStack Table v8', 'Off-main-thread math'],
    path: '/rei',
    query: ''
  }
];

export const HubView: React.FC = () => {
  const navigate = useNavigate();
  const { setActivePropertyId } = useGlobalSuiteStore();

  const [metrics, setMetrics] = useState({
    propertiesCount: 0,
    totalInvested: 0,
    averageYield: 0,
    canvasCards: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const projects = await api.getProjectsDashboard().catch(() => []);

        let propertiesCount = 0;
        let totalInvested = 0;
        let sumYield = 0;
        let propertiesWithYield = 0;

        projects.forEach(p => {
          propertiesCount++;
          
          let projectInvested = 0;
          if (p.mortgageScenario) {
            projectInvested += p.mortgageScenario.downPayment || 0;
          }
          if (p.renovationBudget) {
            projectInvested += p.renovationBudget.totalCapex || 0;
          }
          totalInvested += projectInvested;

          if (p.mortgageScenario && p.mortgageScenario.expectedRent > 0) {
            const rent = p.mortgageScenario.expectedRent;
            const exp = p.mortgageScenario.monthlyExpenses || 0;
            const price = p.mortgageScenario.propertyPrice || 1;
            
            const netYield = (((rent * 12) - (exp * 12)) / price) * 100;
            sumYield += netYield;
            propertiesWithYield++;
          }
        });

        const canvasCards = projects.filter(p => p.propertyId).length;

        setMetrics({
          propertiesCount,
          totalInvested,
          averageYield: propertiesWithYield > 0 ? sumYield / propertiesWithYield : 0,
          canvasCards
        });
      } catch (e) {
        console.error('Error fetching global metrics:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  const handleLaunch = (path: string, query: string = '', setGlobalContext: boolean = false) => {
    if (setGlobalContext) {
      setActivePropertyId('prop-ch-01');
    }
    navigate(`${path}${query}`);
  };

  return (
    <div className="w-full min-h-full overflow-y-auto relative bg-slate-950">
      
      {/* Background Ambient Lights (Optimized for Lighthouse & Memory) */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-[radial-gradient(circle,_var(--tw-gradient-stops))] from-indigo-600/15 to-transparent mix-blend-screen motion-safe:animate-pulse transform-gpu will-change-transform" style={{ animationDuration: '8s' }} />
        <div className="absolute top-[20%] right-[-10%] w-[30%] h-[50%] rounded-full bg-[radial-gradient(circle,_var(--tw-gradient-stops))] from-emerald-600/15 to-transparent mix-blend-screen motion-safe:animate-pulse transform-gpu will-change-transform" style={{ animationDuration: '10s' }} />
        <div className="absolute bottom-[-20%] left-[20%] w-[50%] h-[40%] rounded-full bg-[radial-gradient(circle,_var(--tw-gradient-stops))] from-blue-600/15 to-transparent mix-blend-screen motion-safe:animate-pulse transform-gpu will-change-transform" style={{ animationDuration: '12s' }} />
      </div>

      <div className="relative z-10 p-6 md:p-12 pb-24">
        {/* Hero Section */}
        <div className="max-w-5xl mx-auto mb-16 text-center pt-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/50 backdrop-blur-md mb-6">
            <Sparkles size={14} className="text-emerald-400" />
            <span className="text-xs font-medium tracking-wide text-slate-300 uppercase">Suite 1.0 Completamente Integrada</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold text-white mb-6 tracking-tight drop-shadow-xl">
            PropTech <span className="text-transparent bg-clip-text bg-gradient-to-br from-indigo-400 via-blue-400 to-emerald-400">Architecture</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-400 max-w-3xl mx-auto leading-relaxed">
            Un ecosistema Premium de Micro-Frontends interconectados. No son herramientas aisladas, es el 
            <strong className="text-slate-200"> viaje completo del inversor inmobiliario</strong> operando bajo un único motor.
          </p>
        </div>

        {/* Global Metrics Dashboard */}
        <div className="max-w-6xl mx-auto mb-16">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Activity className="text-blue-400" size={20} />
            Patrimonio Global
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Metric 1 */}
            <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-5 flex flex-col justify-between group hover:border-slate-500/50 transition-colors relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Home size={64} className="text-emerald-400" />
              </div>
              <div className="flex items-center gap-2 text-slate-400 mb-2">
                <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-400">
                  <Home size={16} />
                </div>
                <span className="text-sm font-medium">Propiedades</span>
              </div>
              <div className="text-3xl font-black text-white flex items-baseline gap-2">
                {loading ? <span className="animate-pulse bg-slate-700 rounded h-8 w-12 block" /> : metrics.propertiesCount}
                <span className="text-sm font-normal text-slate-500">en portfolio</span>
              </div>
            </div>

            {/* Metric 2 */}
            <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-5 flex flex-col justify-between group hover:border-slate-500/50 transition-colors relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <PiggyBank size={64} className="text-blue-400" />
              </div>
              <div className="flex items-center gap-2 text-slate-400 mb-2">
                <div className="p-1.5 rounded-md bg-blue-500/10 text-blue-400">
                  <PiggyBank size={16} />
                </div>
                <span className="text-sm font-medium">Cap. Invertido</span>
              </div>
              <div className="text-3xl font-black text-white">
                {loading ? (
                  <span className="animate-pulse bg-slate-700 rounded h-8 w-24 block" />
                ) : (
                  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(metrics.totalInvested)
                )}
              </div>
            </div>

            {/* Metric 3 */}
            <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-5 flex flex-col justify-between group hover:border-slate-500/50 transition-colors relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <TrendingUp size={64} className="text-rose-400" />
              </div>
              <div className="flex items-center gap-2 text-slate-400 mb-2">
                <div className="p-1.5 rounded-md bg-rose-500/10 text-rose-400">
                  <TrendingUp size={16} />
                </div>
                <span className="text-sm font-medium">Yield Medio</span>
              </div>
              <div className="text-3xl font-black text-white flex items-baseline gap-1">
                {loading ? (
                  <span className="animate-pulse bg-slate-700 rounded h-8 w-16 block" />
                ) : (
                  <>{metrics.averageYield.toFixed(2)}<span className="text-xl text-rose-400">%</span></>
                )}
              </div>
            </div>

            {/* Metric 4 */}
            <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-5 flex flex-col justify-between group hover:border-slate-500/50 transition-colors relative overflow-hidden cursor-pointer" onClick={() => handleLaunch('/comparator')}>
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 group-hover:opacity-100 opacity-0 transition-opacity" />
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Layout size={64} className="text-indigo-400" />
              </div>
              <div className="flex items-center gap-2 text-slate-400 mb-2 relative z-10">
                <div className="p-1.5 rounded-md bg-indigo-500/10 text-indigo-400">
                  <Layout size={16} />
                </div>
                <span className="text-sm font-medium">Canvas Activo</span>
              </div>
              <div className="text-3xl font-black text-white flex items-baseline gap-2 relative z-10">
                {loading ? <span className="animate-pulse bg-slate-700 rounded h-8 w-8 block" /> : metrics.canvasCards}
                <span className="text-sm font-normal text-indigo-300">items listos</span>
              </div>
            </div>
            
          </div>
        </div>

        {/* Customer Journey Pipeline (Responsive) */}
        <div className="max-w-6xl mx-auto mb-16 lg:mb-20 overflow-hidden relative">
          {/* Mobile fade edges */}
          <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-slate-950 to-transparent z-20 lg:hidden pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-slate-950 to-transparent z-20 lg:hidden pointer-events-none" />
          
          <div className="overflow-x-auto pb-6 -mb-6 hide-scrollbar snap-x snap-mandatory">
            <div className="flex items-center gap-12 lg:gap-0 lg:justify-between relative w-max lg:w-full px-8 lg:px-0 mx-auto">
              {/* Connecting line */}
              <div className="absolute top-1/2 left-8 right-8 h-1 bg-gradient-to-r from-rose-500/20 via-blue-500/20 to-indigo-500/20 -translate-y-1/2 rounded-full" />
              
              {MODULES.map((mod, i) => (
                <div key={`journey-${mod.id}`} className="relative flex flex-col items-center gap-3 z-10 bg-slate-950 p-2 snap-center shrink-0">
                  <div className={`w-14 h-14 rounded-2xl ${mod.bg} ${mod.border} border-2 flex items-center justify-center shadow-lg backdrop-blur-sm transition-transform motion-safe:hover:scale-110 cursor-pointer transform-gpu will-change-transform`} onClick={() => handleLaunch(mod.path, mod.query)}>
                    <mod.icon size={28} className={mod.color} />
                  </div>
                  <div className="text-center w-24">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Paso {i + 1}</span>
                    <span className="text-xs font-medium text-slate-200 whitespace-nowrap">{mod.title.split(' ')[0]}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modules Grid */}
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-24">
          {MODULES.map((mod) => (
            <div 
              key={mod.id} 
              className={`group relative bg-slate-900/40 backdrop-blur-xl border border-slate-700/50 hover:border-slate-500/80 rounded-2xl p-6 transition-all duration-500 motion-safe:hover:-translate-y-2 flex flex-col transform-gpu ${mod.glow}`}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className={`p-3 rounded-xl ${mod.bg} border border-white/5`}>
                  <mod.icon size={26} className={mod.color} />
                </div>
                <div className="h-px flex-1 mx-4 bg-gradient-to-r from-transparent via-slate-700 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <ArrowRightCircle size={20} className="text-slate-600 group-hover:text-white transition-colors" />
              </div>

              <div>
                <h3 className="text-xl font-bold text-white mb-2 tracking-tight">{mod.title}</h3>
                <p className="text-sm text-slate-400 mb-8 leading-relaxed flex-1">
                  {mod.desc}
                </p>
              </div>

              {/* Tech Stack */}
              <div className="mb-8 mt-auto">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <Code size={12} /> Core Stack
                </p>
                <div className="flex flex-wrap gap-2">
                  {mod.tech.map((t, i) => (
                    <span key={i} className="px-2.5 py-1 text-xs font-medium text-slate-300 bg-slate-800/50 border border-slate-700/50 rounded-md">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => handleLaunch(mod.path, '')}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm"
                >
                  Abrir Módulo
                </button>
                {mod.query && (
                  <button 
                    onClick={() => handleLaunch(mod.path, mod.query, true)}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5 hover:border-white/10 rounded-xl text-sm font-medium transition-all"
                  >
                    Demo Precargada <ArrowRight size={16} className="opacity-50" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Global Architecture Summary */}
        <div className="max-w-5xl mx-auto relative group">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-indigo-500/20 rounded-3xl blur-xl opacity-50 group-hover:opacity-100 transition-opacity duration-700" />
          <div className="relative bg-slate-900/80 backdrop-blur-2xl border border-slate-700/50 rounded-3xl p-8 md:p-12 flex flex-col md:flex-row items-center gap-12">
            <div className="flex-1">
              <h2 className="text-3xl font-extrabold text-white mb-6 flex items-center gap-3">
                <Database className="text-emerald-400" size={32} />
                Arquitectura Core
              </h2>
              <p className="text-base text-slate-400 leading-relaxed mb-8">
                Un modelo de Micro-Frontends integrados vía Vite. Todos los módulos son Lazy-Loaded garantizando tiempos de carga instantáneos. Comparten el paquete interno <code className="text-emerald-400 bg-emerald-900/30 px-1.5 py-0.5 rounded">@shared</code> para consistencia de tipos y uso de <strong>Eventos Custom</strong> (como <code className="text-indigo-400 bg-indigo-900/30 px-1.5 py-0.5 rounded">proptech-navigate</code>) para una comunicación completamente desacoplada.
              </p>
              <div className="flex flex-wrap gap-3">
                {['TypeScript 5', 'Vite (esbuild)', 'Zustand', 'Tailwind v4'].map(tag => (
                  <span key={tag} className="px-4 py-1.5 bg-slate-950 shadow-inner rounded-full text-sm text-slate-200 font-semibold border border-slate-800">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="w-full md:w-1/3 flex justify-center">
              <div className="w-56 h-56 rounded-full border border-slate-700/50 bg-slate-950/50 shadow-2xl flex items-center justify-center relative">
                <div className="absolute inset-4 rounded-full border border-dashed border-slate-600 motion-safe:animate-[spin_40s_linear_infinite] transform-gpu will-change-transform" />
                <div className="absolute inset-12 rounded-full border border-slate-700/80 motion-safe:animate-[spin_30s_linear_infinite_reverse] transform-gpu will-change-transform" />
                <Cpu size={48} className="text-slate-300 relative z-10" />
                <div className="absolute top-0 w-3 h-3 bg-emerald-400 rounded-full shadow-[0_0_15px_rgba(52,211,153,0.8)] -translate-y-1.5 motion-safe:animate-pulse transform-gpu" />
                <div className="absolute bottom-0 w-3 h-3 bg-indigo-400 rounded-full shadow-[0_0_15px_rgba(129,140,248,0.8)] translate-y-1.5 motion-safe:animate-pulse transform-gpu" />
                <div className="absolute left-0 w-3 h-3 bg-rose-400 rounded-full shadow-[0_0_15px_rgba(251,113,133,0.8)] -translate-x-1.5 motion-safe:animate-pulse transform-gpu" style={{ animationDelay: '1s' }} />
                <div className="absolute right-0 w-3 h-3 bg-amber-400 rounded-full shadow-[0_0_15px_rgba(251,191,36,0.8)] translate-x-1.5 motion-safe:animate-pulse transform-gpu" style={{ animationDelay: '1s' }} />
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
