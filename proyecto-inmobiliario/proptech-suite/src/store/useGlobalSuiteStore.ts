import { create } from 'zustand';

interface GlobalSuiteState {
  activePropertyId: string | null;
  isCommandPaletteOpen: boolean;
  setActivePropertyId: (id: string | null) => void;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  toggleCommandPalette: () => void;
}

export const useGlobalSuiteStore = create<GlobalSuiteState>((set) => ({
  activePropertyId: null,
  isCommandPaletteOpen: false,
  setActivePropertyId: (id) => set({ activePropertyId: id }),
  openCommandPalette: () => set({ isCommandPaletteOpen: true }),
  closeCommandPalette: () => set({ isCommandPaletteOpen: false }),
  toggleCommandPalette: () => set((state) => ({ isCommandPaletteOpen: !state.isCommandPaletteOpen })),
}));
