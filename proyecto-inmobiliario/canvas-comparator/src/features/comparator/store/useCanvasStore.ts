import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { 
  CanvasCardState, 
  CanvasNote, 
  OverlayModeState, 
  ViewportState 
} from '../types/canvas';

interface CanvasState {
  cards: CanvasCardState[];
  notes: CanvasNote[];
  overlayMode: OverlayModeState;
  viewport: ViewportState;
  selectedId: string | null;
  activeCanvasId: string;
  version: number;

  // Acciones
  addCard: (card: CanvasCardState) => void;
  updateCardPosition: (id: string, x: number, y: number) => void;
  updateCardDragging: (id: string, isDragging: boolean) => void;
  updateCardCustomMortgage: (propertyId: string, customMortgage: number) => void;
  removeCard: (id: string) => void;
  
  addNote: (note: CanvasNote) => void;
  updateNoteText: (id: string, text: string) => void;
  updateNotePosition: (id: string, x: number, y: number) => void;
  deleteNote: (id: string) => void;
  
  setOverlaySplit: (position: number) => void;
  toggleOverlayMode: (active: boolean) => void;
  
  setViewport: (viewport: Partial<ViewportState>) => void;
  setSelectedId: (id: string | null) => void;
  bringToFront: (id: string, type: 'card' | 'note') => void;
  setActiveCanvasId: (id: string) => void;
  setPresentationMode: (active: boolean) => void;
  
  resetCanvas: () => void;
  resetLayout: () => void;
  hydrateState: (data: any) => void;
}

const DEFAULT_VIEWPORT: ViewportState = {
  stageScale: 1,
  stageX: 0,
  stageY: 0
};

// Custom Storage con Debounce para el Backend
let saveTimeout: NodeJS.Timeout | null = null;

const backendStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return localStorage.getItem(name);
  },
  setItem: (name: string, value: string): void => {
    // 1. Guardado síncrono e inmediato en localStorage
    localStorage.setItem(name, value);

    // 2. Debounce de 1 segundo para no saturar el backend
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(async () => {
      try {
        const parsed = JSON.parse(value);
        const state = parsed.state || {};
        // Utilizamos el activeCanvasId como projectId
        const projectId = state.activeCanvasId;
        
        if (!projectId || projectId === 'default-board') return;
        
        const payload = {
          cards: state.cards || [],
          notes: state.notes || [],
          viewport: state.viewport || { stageScale: 1, stageX: 0, stageY: 0 },
          overlayMode: state.overlayMode || { active: false, splitPosition: 50, opacity: 1 },
          version: state.version || 1
        };

        const res = await fetch(`http://localhost:3000/api/projects/${projectId}/canvas`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (res.status === 409) {
          console.error('Conflicto de versiones: el tablero fue modificado por otra sesión.');
        } else if (res.ok) {
          const data = await res.json();
          // Actualizar la versión local silenciosamente
          if (data.version) {
            const currentLocal = localStorage.getItem(name);
            if (currentLocal) {
              const currentParsed = JSON.parse(currentLocal);
              if (currentParsed.state) {
                currentParsed.state.version = data.version;
                localStorage.setItem(name, JSON.stringify(currentParsed));
              }
            }
          }
        }
      } catch (e) {
        console.error('Error al sincronizar con backend', e);
      }
    }, 1000);
  },
  removeItem: (name: string): void => {
    localStorage.removeItem(name);
  }
};
export const useCanvasStore = create<CanvasState>()(
  persist(
    (set) => ({
      cards: [],
      notes: [],
      overlayMode: {
        active: false,
        splitPosition: 50,
        opacity: 1
      },
      viewport: DEFAULT_VIEWPORT,
      selectedId: null,
      activeCanvasId: 'default-board',
      version: 1,
      presentationMode: false,

      setActiveCanvasId: (id) => set({ activeCanvasId: id }),
      setPresentationMode: (active) => set({ presentationMode: active }),

      addCard: (card) => set((state) => ({ 
        cards: [...state.cards, { ...card, zIndex: state.cards.length }] 
      })),
      
      updateCardPosition: (id, x, y) => set((state) => ({
        cards: state.cards.map((c) => 
          c.id === id ? { ...c, x, y } : c
        )
      })),
      
      updateCardDragging: (id, isDragging) => set((state) => {
        let newCards = [...state.cards];
        
        // Si empezamos a arrastrar, lo ponemos al frente
        if (isDragging) {
          const maxZIndex = Math.max(...state.cards.map(c => c.zIndex), 0);
          newCards = newCards.map(c => 
            c.id === id ? { ...c, isDragging, zIndex: maxZIndex + 1 } : c
          );
        } else {
          newCards = newCards.map(c => 
            c.id === id ? { ...c, isDragging } : c
          );
        }
        
        return { cards: newCards };
      }),

      updateCardCustomMortgage: (propertyId, customMortgage) => set((state) => ({
        cards: state.cards.map((c) => 
          c.propertyId === propertyId ? { ...c, customMortgage } : c
        )
      })),
      
      removeCard: (id) => set((state) => ({
        cards: state.cards.filter(c => c.id !== id),
        selectedId: state.selectedId === id ? null : state.selectedId
      })),

      addNote: (note) => set((state) => ({ 
        notes: [...state.notes, note] 
      })),
      
      updateNoteText: (id, text) => set((state) => ({
        notes: state.notes.map((n) => 
          n.id === id ? { ...n, text } : n
        )
      })),
      
      updateNotePosition: (id, x, y) => set((state) => ({
        notes: state.notes.map((n) => 
          n.id === id ? { ...n, x, y } : n
        )
      })),
      
      deleteNote: (id) => set((state) => ({
        notes: state.notes.filter(n => n.id !== id),
        selectedId: state.selectedId === id ? null : state.selectedId
      })),

      setOverlaySplit: (position) => set((state) => ({
        overlayMode: { ...state.overlayMode, splitPosition: position }
      })),
      
      toggleOverlayMode: (active) => set((state) => ({
        overlayMode: { ...state.overlayMode, active }
      })),

      setViewport: (viewport) => set((state) => ({
        viewport: { ...state.viewport, ...viewport }
      })),

      setSelectedId: (id) => set({ selectedId: id }),

      bringToFront: (id, type) => set((state) => {
        const allZ = [
          ...state.cards.map(c => c.zIndex || 0),
          ...state.notes.map(n => n.zIndex || 0)
        ];
        const nextZ = Math.max(0, ...allZ) + 1;

        if (type === 'card') {
          return { cards: state.cards.map(c => c.id === id ? { ...c, zIndex: nextZ } : c) };
        }
        return { notes: state.notes.map(n => n.id === id ? { ...n, zIndex: nextZ } : n) };
      }),

      resetCanvas: () => set({ cards: [], notes: [] }),

      resetLayout: () => set({ 
        viewport: DEFAULT_VIEWPORT,
        overlayMode: { active: false, splitPosition: 50, opacity: 1 }
      }),

      hydrateState: (data: any) => {
        if (!data || !data.project) return;
        const board = data.canvasBoard;
        set({
          activeCanvasId: data.project.id,
          cards: board?.cards || [],
          notes: board?.notes || [],
          viewport: board?.viewport || DEFAULT_VIEWPORT,
          version: board?.version || 1
        });
      }
    }),
    {
      name: 'canvas-comparator-storage',
      storage: createJSONStorage(() => backendStorage),
    }
  )
);
