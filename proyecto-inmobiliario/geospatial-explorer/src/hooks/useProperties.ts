import { useState, useEffect, useCallback } from 'react';
import { api } from '../../../shared/src/lib/apiClient';
import type { PropertySummary as Property } from '../../../shared/src/types';

export function useProperties() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProperties = useCallback(async (filters?: Parameters<typeof api.getProperties>[0]) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getProperties(filters);
      setProperties(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando propiedades');
      // Fallback crítico: si la API falla, cargar el dataset estático
      const { properties: fallback } = await import('../../../shared/src/data/properties');
      setProperties(fallback as unknown as Property[]); // Quick cast because frontend Property might differ slightly in nested types for now
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  return { properties, loading, error, refetch: fetchProperties };
}
