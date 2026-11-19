import { useEffect, useState } from 'react';

export function usePlannerParams() {
  const [propertyId, setPropertyId] = useState<string | null>(null);

  useEffect(() => {
    // Escuchar cambios iniciales y posibles actualizaciones
    const params = new URLSearchParams(window.location.search);
    setPropertyId(params.get('propertyId'));
  }, []);

  return { propertyId };
}
