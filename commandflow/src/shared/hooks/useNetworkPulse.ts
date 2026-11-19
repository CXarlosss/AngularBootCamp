import { useState, useCallback } from 'react';

export function useNetworkPulse(duration = 800) {
  const [isPulsing, setIsPulsing] = useState(false);

  const triggerPulse = useCallback(() => {
    setIsPulsing(true);
    setTimeout(() => {
      setIsPulsing(false);
    }, duration);
  }, [duration]);

  return { isPulsing, triggerPulse };
}
