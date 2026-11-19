import { create } from 'zustand';
import { temporal } from 'zundo';
import type { Room, CatalogItem, RoomItem } from '../lib/types';
import { v4 as uuidv4 } from 'uuid';

import { properties } from '../../../shared/src/data/properties';
import { useProjectStore } from '../../../shared/src/lib/useProjectStore';
import { api } from '../../../shared/src/lib/apiClient';

export const CATALOG: CatalogItem[] = [
  { id: 'item-1', name: 'Suelo Cerámico Premium', category: 'material', costType: 'per_sqm', cost: 45 },
  { id: 'item-2', name: 'Parquet Roble Natural', category: 'material', costType: 'per_sqm', cost: 65 },
  { id: 'item-3', name: 'Pintura Lisa Lavable', category: 'material', costType: 'per_sqm', cost: 12 },
  { id: 'item-4', name: 'Alicatado Baño/Cocina', category: 'material', costType: 'per_sqm', cost: 35 },
  { id: 'item-5', name: 'Instalación Fontanería Completa', category: 'labor', costType: 'fixed', cost: 1200 },
  { id: 'item-6', name: 'Instalación Eléctrica Completa', category: 'labor', costType: 'fixed', cost: 1500 },
  { id: 'item-7', name: 'Muebles de Cocina a Medida', category: 'mixed', costType: 'fixed', cost: 4500 },
  { id: 'item-8', name: 'Climatización por Conductos', category: 'mixed', costType: 'fixed', cost: 3200 },
];

// Adapt the first shared property's rooms to the planner's model
const defaultProperty = properties.find(p => p.renovation?.rooms?.length > 0) || properties[0];

const INITIAL_ROOMS: Room[] = (defaultProperty.renovation?.rooms || []).map(r => ({
  id: r.id,
  name: r.name.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()), // capitalize
  sqm: r.surfaceArea,
  baseLaborCost: r.condition === 'needs_renovation' ? 800 : r.condition === 'tear_down' ? 1500 : 300,
  items: []
}));

interface PlannerState {
  rooms: Room[];
  addItemToRoom: (catalogItemId: string, roomId: string) => void;
  removeItemFromRoom: (instanceId: string, roomId: string) => void;
  moveItem: (instanceId: string, fromRoomId: string, toRoomId: string, newIndex: number) => void;
  reorderItemInRoom: (roomId: string, oldIndex: number, newIndex: number) => void;
  reset: () => void;
  loadProperty: (propertyId: string) => void;
  activePropertyId: string | null;
  targetQuality: 'standard' | 'premium' | 'luxury';
  setTargetQuality: (quality: 'standard' | 'premium' | 'luxury') => void;
  calculateMetrics: () => {
    totalCapex: number;
    arv: number;
    newRent: number;
    paybackPeriod: number;
  };
  hydrateState: (data: any) => void;
}

let saveTimeout: NodeJS.Timeout | null = null;
const debouncedSync = (state: PlannerState) => {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(async () => {
    const projectId = useProjectStore.getState().activeProjectId;
    if (!projectId) return;

    try {
      const metrics = state.calculateMetrics();
      const payload = {
        totalCapex: metrics.totalCapex,
        qualityTier: state.targetQuality,
        estimatedArv: metrics.arv,
        items: state.rooms
      };
      await api.updateProjectRenovation(projectId, payload);
    } catch (e) {
      console.error('Failed to sync renovation planner', e);
    }
  }, 500);
};

export const usePlannerStore = create<PlannerState>()(
  temporal(
    (set, get) => ({
      activePropertyId: defaultProperty.id,
      targetQuality: 'standard',
      rooms: INITIAL_ROOMS,

      loadProperty: (propertyId) => {
        set((state) => {
          if (state.activePropertyId === propertyId) return state; // Already loaded

          const targetProperty = properties.find(p => p.id === propertyId);
          if (!targetProperty) return state;

          const newRooms: Room[] = (targetProperty.renovation?.rooms || []).map(r => ({
            id: r.id,
            name: r.name.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()),
            sqm: r.surfaceArea,
            baseLaborCost: r.condition === 'needs_renovation' ? 800 : r.condition === 'tear_down' ? 1500 : 300,
            items: []
          }));

          return { 
            activePropertyId: propertyId,
            rooms: newRooms.length > 0 ? newRooms : INITIAL_ROOMS 
          };
        });
      },

      addItemToRoom: (catalogItemId, roomId) => {
        set((state) => {
          const newRooms = state.rooms.map((room) => {
            if (room.id === roomId) {
              return {
                ...room,
                items: [...room.items, { instanceId: crypto.randomUUID(), catalogItemId }],
              };
            }
            return room;
          });
          return { rooms: newRooms };
        });
      },

      removeItemFromRoom: (instanceId, roomId) => {
        set((state) => {
          const newRooms = state.rooms.map((room) => {
            if (room.id === roomId) {
              return {
                ...room,
                items: room.items.filter((item) => item.instanceId !== instanceId),
              };
            }
            return room;
          });
          return { rooms: newRooms };
        });
      },

      moveItem: (instanceId, fromRoomId, toRoomId, newIndex) => {
        set((state) => {
          const fromRoom = state.rooms.find(r => r.id === fromRoomId);
          if (!fromRoom) return state;
          
          const item = fromRoom.items.find(i => i.instanceId === instanceId);
          if (!item) return state;

          const newRooms = state.rooms.map((room) => {
            if (room.id === fromRoomId) {
              return {
                ...room,
                items: room.items.filter(i => i.instanceId !== instanceId),
              };
            }
            return room;
          });

          const newState = {
            rooms: newRooms.map(room => {
              if (room.id === toRoomId) {
                const updatedItems = [...room.items];
                updatedItems.splice(newIndex, 0, item);
                return { ...room, items: updatedItems };
              }
              return room;
            })
          };
          debouncedSync({ ...get(), ...newState });
          return newState;
        });
      },

      reorderItemInRoom: (roomId, oldIndex, newIndex) => {
        set((state) => {
          const newRooms = state.rooms.map((room) => {
            if (room.id === roomId) {
              const newItems = [...room.items];
              const [movedItem] = newItems.splice(oldIndex, 1);
              newItems.splice(newIndex, 0, movedItem);
              return { ...room, items: newItems };
            }
            return room;
          });
          return { rooms: newRooms };
        });
      },

      setTargetQuality: (quality) => set((state) => {
        const newState = { targetQuality: quality };
        debouncedSync({ ...state, ...newState });
        return newState;
      }),

      calculateMetrics: () => {
        const state = get();
        const property = properties.find(p => p.id === state.activePropertyId) || properties[0];
        
        let totalCapex = 0;
        state.rooms.forEach(room => {
          let roomCost = room.baseLaborCost;
          room.items.forEach(item => {
            const catalogItem = CATALOG.find(c => c.id === item.catalogItemId);
            if (catalogItem) {
              if (catalogItem.costType === 'per_sqm') {
                roomCost += catalogItem.cost * room.sqm;
              } else {
                roomCost += catalogItem.cost;
              }
            }
          });
          totalCapex += roomCost;
        });

        const contingency = totalCapex * 0.10;
        totalCapex += contingency;

        let arvMultiplier = 1.2;
        let rentUplift = 200;

        if (state.targetQuality === 'premium') {
          arvMultiplier = 1.5;
          rentUplift = 400;
          totalCapex *= 1.3; // Premium materials cost more
        } else if (state.targetQuality === 'luxury') {
          arvMultiplier = 2.0;
          rentUplift = 800;
          totalCapex *= 1.8; // Luxury materials cost much more
        }

        const arv = property.price + (totalCapex * arvMultiplier);
        
        const currentRent = property.estimatedMonthlyRent || (property.price * 0.05 / 12);
        const newRent = currentRent + rentUplift;
        
        const annualRentIncrease = (newRent - currentRent) * 12;
        const paybackPeriod = annualRentIncrease > 0 ? totalCapex / annualRentIncrease : 0;

        return {
          totalCapex,
          arv,
          newRent,
          paybackPeriod
        };
      },

      reset: () => set((state) => {
        const newState = { rooms: INITIAL_ROOMS, targetQuality: 'standard' as const };
        debouncedSync({ ...state, ...newState });
        return newState;
      }),

      hydrateState: (data) => {
        if (!data || !data.renovationBudget) return;
        const b = data.renovationBudget;
        set({
          targetQuality: (b.qualityTier as any) || 'standard',
          rooms: b.items || INITIAL_ROOMS
        });
      }
    }),
    { limit: 100 }
  )
);

if (typeof window !== 'undefined') {
  window.addEventListener('proptech-hydrate-project', (e: Event) => {
    const customEvent = e as CustomEvent<any>;
    usePlannerStore.getState().hydrateState(customEvent.detail);
  });
}
usePlannerStore.subscribe((state) => debouncedSync(state));
