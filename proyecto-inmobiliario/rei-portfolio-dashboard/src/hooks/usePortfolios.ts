import { useState, useEffect, useCallback } from 'react';
import { api } from '../../../shared/src/lib/apiClient';
import type { Portfolio, PortfolioProperty } from '../../../shared/src/types';
import { properties as allProperties } from '../../../shared/src/data/properties';

export function usePortfolios() {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPortfolios = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dashboardProjects = await api.getProjectsDashboard();
      
      const globalPortfolio: Portfolio = {
        id: 'global-portfolio',
        name: 'Global Portfolio',
        description: 'Consolidated Investment Projects',
        userId: 'demo@proptech.com',
        properties: dashboardProjects
          .filter(p => p.propertyId)
          .map(p => {
            const propData = allProperties.find(prop => prop.id === p.propertyId);
            if (!propData) return null;
            
            const actualPurchasePrice = p.mortgageScenario?.propertyPrice || propData.price;
            const downPayment = p.mortgageScenario?.downPayment || (actualPurchasePrice * 0.2);
            const renovationCost = p.renovationBudget?.totalCapex || 0;
            
            return {
              id: p.id,
              property: propData as any,
              actualPurchasePrice,
              downPayment,
              closingCosts: actualPurchasePrice * 0.1, // Standard 10% ITPAJD + Notary
              renovationCost
            };
          }).filter(Boolean) as PortfolioProperty[]
      };

      setPortfolios([globalPortfolio]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando portfolios');
    } finally {
      setLoading(false);
    }
  }, []);

  const updateRenovationCost = useCallback(async (ppId: string, cost: number) => {
    try {
      // Update local state optimistically
      setPortfolios(prev => prev.map(p => ({
        ...p,
        properties: p.properties.map(pp => 
          pp.id === ppId ? { ...pp, renovationCost: cost } : pp
        )
      })));
      return { id: ppId, renovationCost: cost } as PortfolioProperty;
    } catch (err) {
      console.error('Error actualizando coste de reforma:', err);
      throw err;
    }
  }, []);

  const addProperty = useCallback(async (portfolioId: string, propertyId: string, downPayment: number, actualPurchasePrice: number) => {
    try {
      const newProject = await api.createProject({
        name: `Proyecto ${propertyId.substring(0, 5)}`,
        description: 'Creado desde REI Dashboard'
      });
      await fetchPortfolios();
      return {} as PortfolioProperty; // Dummy return
    } catch (err) {
      console.error('Error añadiendo propiedad:', err);
      throw err;
    }
  }, [fetchPortfolios]);

  const removeProperty = useCallback(async (ppId: string) => {
    setPortfolios(prev => prev.map(p => ({
      ...p,
      properties: p.properties.filter(pp => pp.id !== ppId)
    })));
  }, []);

  useEffect(() => {
    fetchPortfolios();
  }, [fetchPortfolios]);

  return { portfolios, loading, error, refetch: fetchPortfolios, updateRenovationCost, addProperty, removeProperty };
}
