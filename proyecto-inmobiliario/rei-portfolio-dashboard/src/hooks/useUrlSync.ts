import { useEffect } from 'react';
import { useDashboardStore } from '../store/useDashboardStore';
import type { ScenarioType } from '../models/types';

export const useUrlSync = () => {
  const {
    activeScenario,
    cityFilter,
    assetTypeFilter,
    setActiveScenario,
    setCityFilter,
    setAssetTypeFilter,
  } = useDashboardStore();

  // Load from URL on initial mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const scenario = params.get('scenario') as ScenarioType;
    const city = params.get('city');
    const assetType = params.get('assetType');

    if (scenario && ['Optimistic', 'Base', 'Pessimistic'].includes(scenario)) {
      setActiveScenario(scenario);
    }
    if (city) setCityFilter(city);
    if (assetType) setAssetTypeFilter(assetType);
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  // Save to URL on state changes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    
    params.set('scenario', activeScenario);
    
    if (cityFilter) {
      params.set('city', cityFilter);
    } else {
      params.delete('city');
    }

    if (assetTypeFilter) {
      params.set('assetType', assetTypeFilter);
    } else {
      params.delete('assetType');
    }

    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, '', newUrl);
  }, [activeScenario, cityFilter, assetTypeFilter]);
};
