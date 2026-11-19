import { Property } from '../types/property';
import { properties } from './properties';

/**
 * Simulador de Hipotecas: Returns properties suitable for mortgage simulation, 
 * typically excluding 'tear_down' properties which might be harder to finance 
 * and keeping those with higher prices for realistic simulation.
 */
export const getFeaturedMortgageProperties = (): Property[] => {
  return properties
    .filter(p => p.condition !== 'tear_down' && p.price > 300000)
    .slice(0, 5);
};

/**
 * Comparador Canvas: Returns a pair of properties for comparison.
 * If specific IDs are not provided, it selects two diverse properties.
 */
export const getComparisonPair = (idA?: string, idB?: string): [Property, Property] => {
  if (idA && idB) {
    const propA = properties.find(p => p.id === idA);
    const propB = properties.find(p => p.id === idB);
    if (propA && propB) return [propA, propB];
  }
  
  // Default diverse pair (e.g., an expensive one and an affordable one)
  const propA = properties[0];
  const propB = properties[properties.length - 1];
  
  return [propA, propB];
};

/**
 * Dashboard de Inversión: Returns the full list of properties.
 */
export const getAllInvestmentProperties = (): Property[] => {
  return properties;
};

/**
 * Explorador Geoespacial: Returns a valid GeoJSON FeatureCollection.
 */
export const getPropertiesGeoJSON = () => {
  return {
    type: 'FeatureCollection',
    features: properties.map(p => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [p.location.lng, p.location.lat] // GeoJSON expects [longitude, latitude]
      },
      properties: {
        id: p.id,
        title: p.title,
        type: p.type,
        condition: p.condition,
        price: p.price,
        district: p.district,
        coverUrl: p.media.coverUrl,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        surfaceArea: p.surfaceArea,
        pricePerSqm: p.pricePerSqm,
        expectedGrossYield: p.financials.expectedGrossYield
      }
    }))
  };
};

/**
 * Planificador de Reformas: Returns properties that are not 'brand_new'.
 */
export const getRenovationCandidates = (): Property[] => {
  return properties.filter(p => p.condition !== 'brand_new');
};
