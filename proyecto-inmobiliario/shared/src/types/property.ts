// ═══════════════════════════════════════════════════════════
// CANÓNICO: Modelo de dominio de Property (fuente única de verdad)
// ═══════════════════════════════════════════════════════════

export type PropertyType = 'apartment' | 'penthouse' | 'duplex' | 'studio';
export type PropertyCondition = 'brand_new' | 'good_condition' | 'needs_renovation' | 'tear_down';
export type RoomName = 'living_room' | 'kitchen' | 'master_bedroom' | 'bedroom' | 'bathroom';
export type EnergyRating = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface RoomBreakdown {
  id: string;
  name: RoomName;
  surfaceArea: number;
  condition: PropertyCondition;
}

export interface FinancialProfile {
  estimatedMonthlyRent: number;
  monthlyCommunityFees: number;
  annualIbi: number;
  annualInsurance: number;
  expectedGrossYield: number;
  expectedNetYield: number;
  historicalOccupancyRate: number;
}

export interface RenovationProfile {
  estimatedCostMin: number;
  estimatedCostMax: number;
  suggestedScope: string;
  rooms: RoomBreakdown[];
}

export interface PropertyMedia {
  coverUrl: string;
  floorPlanSvgUrl: string;
  galleryUrls: string[];
}

// ── Modelo de dominio (forma rica, usada por canvas-comparator, etc.) ──
export interface Property {
  id: string;
  title: string;
  type: PropertyType;
  condition: PropertyCondition;
  location: Coordinates;
  address: string;
  district: string;
  surfaceArea: number;
  price: number;
  pricePerSqm: number;
  estimatedItp: number;
  bedrooms: number;
  bathrooms: number;
  hasElevator: boolean;
  hasTerrace: boolean;
  energyRating: EnergyRating;
  financials: FinancialProfile;
  renovation: RenovationProfile;
  media: PropertyMedia;
}

// ═══════════════════════════════════════════════════════════
// DTO de wire: forma plana tal como viene del API (schema Prisma)
// NOTA: Provisional hasta que el monorepo extraiga los tipos
//       de Prisma a este paquete compartido.
// ═══════════════════════════════════════════════════════════

export interface PropertySummary {
  id: string;
  title: string;
  district: string;
  city: string;
  price: number;
  sqm: number;
  bedrooms: number;
  bathrooms: number;
  yearBuilt?: number;
  lat: number;
  lng: number;
  imageUrl?: string;
  estimatedMonthlyRent?: number;
  operatingExpenses?: number;
}

export interface ApiError {
  message: string;
  code?: string;
}

// ── Tipos de Portfolio (Movidos desde apiClient.ts) ──
export interface PortfolioProperty {
  id: string;
  portfolioId: string;
  propertyId: string;
  property: PropertySummary; // Prisma puebla la forma plana
  actualPurchasePrice: number;
  downPayment: number;
  closingCosts: number;
  renovationCost: number;
  purchaseDate?: string;
}

export interface Portfolio {
  id: string;
  name: string;
  description?: string;
  defaultScenario: 'optimistic' | 'base' | 'pessimistic';
  createdAt: string;
  updatedAt: string;
  properties: PortfolioProperty[];
}

// ═══════════════════════════════════════════════════════════
// Adaptador: DTO del API → modelo de dominio
// Rellena defaults razonables para campos que el API aún no expone.
// ═══════════════════════════════════════════════════════════

export function propertySummaryToDomain(dto: PropertySummary): Property {
  return {
    id: dto.id,
    title: dto.title,
    type: 'apartment',              // TODO: exponer desde el API
    condition: 'good_condition',    // TODO: exponer desde el API
    location: { lat: dto.lat, lng: dto.lng },
    address: '',                    // TODO: exponer desde el API
    district: dto.district,
    surfaceArea: dto.sqm,
    price: dto.price,
    pricePerSqm: Math.round(dto.price / dto.sqm),
    estimatedItp: Math.round(dto.price * 0.06), // TODO: usar ITP dinámico por CCAA
    bedrooms: dto.bedrooms,
    bathrooms: dto.bathrooms,
    hasElevator: false,             // TODO: exponer desde el API
    hasTerrace: false,              // TODO: exponer desde el API
    energyRating: 'D',              // TODO: exponer desde el API
    financials: {
      estimatedMonthlyRent: dto.estimatedMonthlyRent ?? 0,
      monthlyCommunityFees: 0,
      annualIbi: 0,
      annualInsurance: 0,
      expectedGrossYield: 0,
      expectedNetYield: 0,
      historicalOccupancyRate: 0,
    },
    renovation: {
      estimatedCostMin: 0,
      estimatedCostMax: 0,
      suggestedScope: '',
      rooms: [],
    },
    media: {
      coverUrl: dto.imageUrl ?? '',
      floorPlanSvgUrl: '',
      galleryUrls: dto.imageUrl ? [dto.imageUrl] : [],
    },
  };
}
