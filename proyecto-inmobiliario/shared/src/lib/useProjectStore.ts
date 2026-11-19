import { create } from 'zustand';
import { api } from './apiClient';

interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ProjectState {
  activeProjectId: string | null;
  projects: Project[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  setActiveProject: (id: string) => Promise<void>;
  loadProjects: () => Promise<void>;
  createProject: (name: string, description?: string) => Promise<string>;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  activeProjectId: null,
  projects: [],
  isLoading: false,
  error: null,

  loadProjects: async () => {
    set({ isLoading: true, error: null });
    try {
      const projects = await api.getProjects();
      set({ projects, isLoading: false });
      
      // If we have projects but no active project, select the first one
      if (projects.length > 0 && !get().activeProjectId) {
        // We do this via get() to avoid direct state mutation during action
        await get().setActiveProject(projects[0].id);
      }
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  setActiveProject: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const fullData = await api.getProjectFull(id);
      
      set({ activeProjectId: id, isLoading: false });

      // Dispatch global hydration event
      window.dispatchEvent(
        new CustomEvent('proptech-hydrate-project', {
          detail: fullData
        })
      );
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  createProject: async (name: string, description?: string) => {
    set({ isLoading: true, error: null });
    try {
      const newProject = await api.createProject({ name, description });
      const projects = await api.getProjects(); // Refresh list
      set({ projects, isLoading: false });
      await get().setActiveProject(newProject.id);
      return newProject.id;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  }
}));
