import { create } from 'zustand';

interface TaskUIState {
  selectedTaskId: string | null;
  isDetailPanelOpen: boolean;
  setSelectedTaskId: (id: string | null) => void;
  openDetailPanel: (id: string) => void;
  closeDetailPanel: () => void;
}

export const useTaskUIStore = create<TaskUIState>()((set) => ({
  selectedTaskId: null,
  isDetailPanelOpen: false,

  setSelectedTaskId: (id) => set({ selectedTaskId: id }),
  openDetailPanel: (id) => set({ selectedTaskId: id, isDetailPanelOpen: true }),
  closeDetailPanel: () => set({ isDetailPanelOpen: false }),
}));
