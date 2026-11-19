import { QueryClient } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { get, set, del } from 'idb-keyval';

const idbStorage = {
  getItem: async (key: string) => {
    const val = await get(key);
    return val === undefined ? null : val;
  },
  setItem: async (key: string, value: string) => {
    await set(key, value);
  },
  removeItem: async (key: string) => {
    await del(key);
  },
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, 
      gcTime: 1000 * 60 * 60 * 24, 
      retry: (failureCount, error) => {
        if (error instanceof Error && error.message.includes('40')) return false;
        // Cortafuegos: Maximo 1 reintento para evitar DDoS al servidor
        return failureCount < 1;
      },
      refetchOnWindowFocus: false, // Evita auto-DDoS al cambiar de pestaña
    },
    mutations: {
      retry: 2,
    },
  },
});

export const persister = createAsyncStoragePersister({
  storage: idbStorage, 
  key: 'COMMANDFLOW_QUERY_CACHE_V1', 
  throttleTime: 1000, 
});
