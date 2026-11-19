import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type WorkspaceId = 'cargo' | 'fitcoach' | 'forge';

interface WorkspaceState {
  activeWorkspace: WorkspaceId;
  setWorkspace: (ws: WorkspaceId) => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      activeWorkspace: 'cargo',
      setWorkspace: (ws) => set({ activeWorkspace: ws }),
    }),
    { name: 'commandflow-workspace-context' }
  )
);
