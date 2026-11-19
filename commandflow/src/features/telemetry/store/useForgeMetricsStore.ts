import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { get, set, del } from 'idb-keyval';

const idbStorage = {
  getItem: async (name: string) => (await get(name)) || null,
  setItem: async (name: string, value: string) => await set(name, value),
  removeItem: async (name: string) => await del(name),
};

export interface ForgeMetrics {
  leadsGenerated: number;
  activeWorkflows: number;
  promptExecutions: number;
  conversionRate: number;
  telemetryStream: number[];
  lastSync: string | null;
}

interface ForgeMetricsState {
  metrics: ForgeMetrics;
  setMetrics: (metrics: Partial<ForgeMetrics>) => void;
}

export const useForgeMetricsStore = create<ForgeMetricsState>()(
  persist(
    (set) => ({
      metrics: {
        leadsGenerated: 0,
        activeWorkflows: 0,
        promptExecutions: 0,
        conversionRate: 0.0,
        telemetryStream: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        lastSync: null,
      },
      setMetrics: (newMetrics) => set((state) => ({ 
        metrics: { ...state.metrics, ...newMetrics, lastSync: new Date().toISOString() } 
      })),
    }),
    {
      name: 'commandflow-forge-metrics',
      storage: createJSONStorage(() => idbStorage),
    }
  )
);
