import { useState, useEffect } from 'react';

export interface OllamaTelemetry {
  timestamp: string;
  ollamaStatus: 'online' | 'offline';
  cpuLoad: number;
  memoryUsage: number;
}

export function useOllamaTelemetry(pollingInterval = 2000) {
  const [telemetry, setTelemetry] = useState<OllamaTelemetry>({
    timestamp: new Date().toISOString(),
    ollamaStatus: 'offline',
    cpuLoad: 0,
    memoryUsage: 0,
  });
  
  const [isPolling, setIsPolling] = useState(true);

  useEffect(() => {
    if (!isPolling) return;

    let timeoutId: NodeJS.Timeout;

    const fetchTelemetry = async () => {
      try {
        const res = await fetch('/api/telemetry/ollama', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setTelemetry(data);
        }
      } catch (error) {
        console.error("Telemetry polling failed", error);
      } finally {
        timeoutId = setTimeout(fetchTelemetry, pollingInterval);
      }
    };

    fetchTelemetry();

    return () => clearTimeout(timeoutId);
  }, [isPolling, pollingInterval]);

  return {
    telemetry,
    togglePolling: () => setIsPolling(!isPolling),
  };
}
