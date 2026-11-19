import { useQuery } from '@tanstack/react-query';
import { useForgeMetricsStore, ForgeMetrics } from '../store/useForgeMetricsStore';

// Simulamos la obtención de datos desde Supabase/n8n
const fetchRemoteMetrics = async (): Promise<ForgeMetrics> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Estos datos vendrían del backend (Postgres)
      resolve({
        leadsGenerated: 1420,
        activeWorkflows: 8,
        promptExecutions: 8543,
        conversionRate: 14.2,
        telemetryStream: [40, 65, 30, 80, 45, 90, 20, 50, 70, 85, 30, 40], // Simulación de stream 
        lastSync: new Date().toISOString(),
      });
    }, 1500); // Retardo simulado de red para comprobar que el UI no se bloquea
  });
};

export function useForgeMetrics() {
  const { metrics, setMetrics } = useForgeMetricsStore();

  return useQuery({
    queryKey: ['forge-metrics-v1'],
    queryFn: async () => {
      const remoteData = await fetchRemoteMetrics();
      // Al recibir los nuevos datos, actualizamos silenciosamente IndexedDB vía Zustand
      setMetrics(remoteData);
      return remoteData;
    },
    // El núcleo Local-First: Usamos la memoria IndexedDB como initialData.
    // Esto fuerza a TanStack a mostrar los datos oxidados (stale) a 0ms en el primer render,
    // mientras la queryFn ejecuta una revalidación fantasma por debajo.
    initialData: metrics,
    staleTime: 60000, 
    refetchOnMount: true, // Revalidación fantasma garantizada
  });
}
