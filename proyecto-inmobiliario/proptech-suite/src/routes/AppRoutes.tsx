import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { GlobalLayout } from '../components/layout/GlobalLayout';
import { HubView } from '../features/hub/HubView';
import { Loader } from 'lucide-react';
import { useSimulatorStore } from '../../../mortgage-simulator/src/store/useSimulatorStore';
import type { Property } from '../../../shared/src/types/property';

// Lazy loading the existing views from the workspaces
const MortgageView = lazy(() => import('../../../mortgage-simulator/src/App'));
const CanvasComparatorView = lazy(() => import('../../../canvas-comparator/src/App'));
const ReiDashboardView = lazy(() => import('../../../rei-portfolio-dashboard/src/App'));
const RenovationPlannerView = lazy(() => import('../../../renovation-planner/src/App'));

// Fallbacks for not-yet-built projects (3, 4, 5)
const FallbackLoader = () => (
  <div className="flex items-center justify-center w-full h-[calc(100vh-64px)] bg-slate-950">
    <div className="flex flex-col items-center gap-4 text-emerald-500">
      <Loader className="animate-spin" size={40} />
      <p className="text-sm font-medium animate-pulse text-slate-400">Cargando Módulo...</p>
    </div>
  </div>
);

export function AppRoutes() {
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<{ path: string }>;
      if (customEvent.detail && customEvent.detail.path) {
        navigate(customEvent.detail.path);
      }
    };
    const simulatorHandler = (e: Event) => {
      const customEvent = e as CustomEvent<Property>;
      const property = customEvent.detail;
      
      // Update simulator store with the property details
      useSimulatorStore.getState().setPropertyId(property.id);
      useSimulatorStore.getState().setMortgageInput({
        propertyPrice: property.price,
        downPayment: property.price * 0.2, // Default 20% down payment
      });
      useSimulatorStore.getState().setInvestmentAssumptions({
        monthlyRent: property.financials.estimatedMonthlyRent || (property.price * 0.05 / 12)
      });
      
      navigate('/mortgage');
    };

    window.addEventListener('proptech-navigate', handler);
    window.addEventListener('open-mortgage-simulator', simulatorHandler as EventListener);
    
    return () => {
      window.removeEventListener('proptech-navigate', handler);
      window.removeEventListener('open-mortgage-simulator', simulatorHandler as EventListener);
    };
  }, [navigate]);

  return (
    <Routes>
      <Route path="/" element={<GlobalLayout />}>
        {/* Hub principal */}
        <Route index element={<HubView />} />
        
        {/* Proyecto 1: Simulador Hipoteca */}
        <Route 
          path="mortgage" 
          element={
            <Suspense fallback={<FallbackLoader />}>
              <MortgageView />
            </Suspense>
          } 
        />
        
        {/* Proyecto 2: Comparador Canvas */}
        <Route 
          path="comparator" 
          element={
            <Suspense fallback={<FallbackLoader />}>
              <CanvasComparatorView />
            </Suspense>
          } 
        />

        {/* Proyecto 3: REI Dashboard */}
        <Route 
          path="rei" 
          element={
            <Suspense fallback={<FallbackLoader />}>
              <ReiDashboardView />
            </Suspense>
          } 
        />

        {/* Proyecto 5: Renovation Planner */}
        <Route 
          path="planner" 
          element={
            <Suspense fallback={<FallbackLoader />}>
              <RenovationPlannerView />
            </Suspense>
          } 
        />
      </Route>
    </Routes>
  );
}
