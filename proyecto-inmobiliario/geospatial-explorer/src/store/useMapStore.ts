import { create } from 'zustand';
import { MOCK_PROPERTIES } from '../lib/mockData';
import type { Property } from '../lib/mockData';

interface MapState {
  properties: Property[];
  visibleProperties: Property[];
  hoveredPropertyId: string | null;
  selectedPropertyId: string | null;
  
  // View Modes
  viewMode: 'pins' | 'heatmap-yield' | 'heatmap-price';
  
  // Filters
  minPrice: number;
  maxPrice: number;
  minRooms: number;
  minSqm: number;
  minYield: number;
  selectedNeighborhoods: string[];
  
  // Map viewport (to track what's currently on screen)
  bounds: [number, number, number, number] | null; // [minLng, minLat, maxLng, maxLat]
  
  // Actions
  setVisibleProperties: (properties: Property[]) => void;
  setHoveredPropertyId: (id: string | null) => void;
  setSelectedPropertyId: (id: string | null) => void;
  setBounds: (bounds: [number, number, number, number]) => void;
  setViewMode: (mode: 'pins' | 'heatmap-yield' | 'heatmap-price') => void;
  
  // Filter actions
  setMinPrice: (price: number) => void;
  setMaxPrice: (price: number) => void;
  setMinRooms: (rooms: number) => void;
  setMinSqm: (sqm: number) => void;
  setMinYield: (yieldVal: number) => void;
  toggleNeighborhood: (neighborhood: string) => void;
}

export const useMapStore = create<MapState>((set) => ({
  properties: MOCK_PROPERTIES,
  visibleProperties: [],
  hoveredPropertyId: null,
  selectedPropertyId: null,
  viewMode: 'heatmap-yield',
  
  minPrice: 0,
  maxPrice: 2000000,
  minRooms: 1,
  minSqm: 0,
  minYield: 0,
  selectedNeighborhoods: [],
  
  bounds: null,
  
  setVisibleProperties: (properties) => set({ visibleProperties: properties }),
  setHoveredPropertyId: (id) => set({ hoveredPropertyId: id }),
  setSelectedPropertyId: (id) => set({ selectedPropertyId: id }),
  setBounds: (bounds) => set({ bounds }),
  setViewMode: (mode) => set({ viewMode: mode }),
  
  setMinPrice: (minPrice) => set({ minPrice }),
  setMaxPrice: (maxPrice) => set({ maxPrice }),
  setMinRooms: (minRooms) => set({ minRooms }),
  setMinSqm: (minSqm) => set({ minSqm }),
  setMinYield: (minYield) => set({ minYield }),
  toggleNeighborhood: (neighborhood) => set((state) => ({
    selectedNeighborhoods: state.selectedNeighborhoods.includes(neighborhood)
      ? state.selectedNeighborhoods.filter(n => n !== neighborhood)
      : [...state.selectedNeighborhoods, neighborhood]
  })),
}));
