import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { get, set, del } from 'idb-keyval';
import { Task } from '@/features/tasks/schemas/task.schema';
import { batchUpsertTasksAction } from '@/features/tasks/actions/task.actions';

const idbStorage = {
  getItem: async (name: string) => {
    return (await get(name)) || null;
  },
  setItem: async (name: string, value: string) => {
    await set(name, value);
  },
  removeItem: async (name: string) => {
    await del(name);
  },
};

interface MutationAction {
  id: string;
  patch: Partial<Task>;
  previous: Partial<Task>;
}

interface SyncEngineState {
  queue: Record<string, Partial<Task>>;
  isSyncing: boolean;
  history: MutationAction[];
  
  queueTaskMutation: (id: string, data: Partial<Task>) => void;
  processQueue: () => Promise<void>;
  pushHistory: (action: MutationAction) => void;
  undoLastAction: () => MutationAction | null;
}

export const useSyncEngine = create<SyncEngineState>()(
  persist(
    (set, get) => ({
      queue: {},
      isSyncing: false,
      history: [],

      // Push history (Max 50 actions)
      pushHistory: (action) => set((state) => ({
        history: [...state.history, action].slice(-50)
      })),

      // Undo interceptando la cola
      undoLastAction: () => {
        const state = get();
        if (state.history.length === 0) return null;
        
        const lastAction = state.history[state.history.length - 1];
        
        // Remove from history
        set((state) => ({
          history: state.history.slice(0, -1)
        }));

        // Invertimos la mutación enviando el estado anterior a la cola
        state.queueTaskMutation(lastAction.id, lastAction.previous);

        return lastAction;
      },

      // Squashing: si la tarea ya está en la cola, fusionamos los parches
      queueTaskMutation: (id, data) => set((state) => ({
        queue: {
          ...state.queue,
          [id]: {
            ...(state.queue[id] || {}),
            ...data,
            id,
          },
        }
      })),

      // Drenaje controlado (Chunking & Batches)
      processQueue: async () => {
        const { queue, isSyncing } = get();
        const pendingIds = Object.keys(queue);
        
        if (pendingIds.length === 0 || isSyncing) return;

        set({ isSyncing: true });

        // Extraemos un chunk de máximo 500 registros
        const CHUNK_SIZE = 500;
        const chunkIds = pendingIds.slice(0, CHUNK_SIZE);
        const chunkPayload = chunkIds.map(id => queue[id]);

        try {
          const result = await batchUpsertTasksAction(chunkPayload);
          
          if (!result?.data?.tasks) throw new Error("Batch sync failed");

          // Si el servidor responde 200, eliminamos los procesados de la cola local
          set((state) => {
            const nextQueue = { ...state.queue };
            chunkIds.forEach(id => delete nextQueue[id]);
            return { queue: nextQueue };
          });

        } catch (error) {
          console.error("Sync Engine Error:", error);
          // Si falla (Offline o 500), no borramos la cola. Se reintentará en el próximo ciclo.
        } finally {
          set({ isSyncing: false });
        }
      },
    }),
    {
      name: 'commandflow-sync-queue',
      storage: createJSONStorage(() => idbStorage),
    }
  )
);
