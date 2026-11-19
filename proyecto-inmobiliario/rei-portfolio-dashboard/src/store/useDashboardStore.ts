import { create } from 'zustand';
import type { ScenarioType, MacroScenario } from '../models/types';

interface DashboardState {
  activeScenario: ScenarioType | 'Custom';
  customScenario: MacroScenario;
  cityFilter: string | null;
  assetTypeFilter: string | null;
  renovationCosts: Record<string, number>;
  setActiveScenario: (scenario: ScenarioType | 'Custom') => void;
  setCustomScenario: (updates: Partial<MacroScenario>) => void;
  setCityFilter: (city: string | null) => void;
  setAssetTypeFilter: (assetType: string | null) => void;
  setRenovationCost: (propertyId: string, cost: number) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  activeScenario: 'Base',
  customScenario: { type: 'Custom' as any, inflationRate: 2.5, vacancyModifier: 0, rentIncrease: 3, expenseIncrease: 3, mortgageInterestRate: 3.5 },
  cityFilter: null,
  assetTypeFilter: null,
  renovationCosts: {},
  setActiveScenario: (scenario) => set({ activeScenario: scenario }),
  setCustomScenario: (updates) => set((state) => ({ customScenario: { ...state.customScenario, ...updates } })),
  setCityFilter: (city) => set({ cityFilter: city }),
  setAssetTypeFilter: (assetType) => set({ assetTypeFilter: assetType }),
  setRenovationCost: (propertyId, cost) => set((state) => ({
    renovationCosts: { ...state.renovationCosts, [propertyId]: cost }
  })),
}));
