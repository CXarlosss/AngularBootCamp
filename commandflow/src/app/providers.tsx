"use client";

import { ReactNode } from 'react';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient, persister } from '@/core/query-client';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <PersistQueryClientProvider 
      client={queryClient} 
      persistOptions={{ persister, maxAge: 1000 * 60 * 60 * 24 }}
      onSuccess={() => console.log('Hidratación desde IndexedDB completada con éxito. (0ms visual impact)')}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
