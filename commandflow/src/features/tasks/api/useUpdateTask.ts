import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UpdateTaskInput, Task } from '../schemas/task.schema';
import { useSyncEngine } from '@/features/sync/store/useSyncEngine';
import { useWorkspaceStore } from '@/features/workspaces/store/useWorkspaceStore';

interface UpdateParams {
  id: string;
  data: UpdateTaskInput;
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  const queueTaskMutation = useSyncEngine(state => state.queueTaskMutation);
  const pushHistory = useSyncEngine(state => state.pushHistory);
  const activeWorkspace = useWorkspaceStore(state => state.activeWorkspace);

  return useMutation({
    mutationFn: async ({ id, data }: UpdateParams) => {
      // 1. Enviamos los cambios al Transaction Log local (Zustand + IndexedDB)
      queueTaskMutation(id, data);
      
      // 2. Resolvemos optimísticamente al instante sin tocar la red
      return { id, ...data } as Task;
    },
    onMutate: async ({ id, data }) => {
      // 1. Cancelamos peticiones en vuelo
      await queryClient.cancelQueries({ queryKey: ['tasks-v2', activeWorkspace] });
      
      // 2. Congelamos el Snapshot histórico para el posible rollback
      const previousTasks = queryClient.getQueryData<Task[]>(['tasks-v2', activeWorkspace]);
      
      // 2.5 Guardamos en la pila del Time Travel (Undo/Redo)
      const task = previousTasks?.find(t => t.id === id);
      if (task) {
        const prevData: Partial<Task> = {};
        for (const key of Object.keys(data)) {
           prevData[key as keyof Task] = task[key as keyof Task];
        }
        pushHistory({ id, patch: data, previous: prevData });
      }

      // 3. Mutamos la memoria optimísticamente a 60 FPS
      queryClient.setQueryData<Task[]>(['tasks-v2', activeWorkspace], (old) => {
        if (!old) return old;
        return old.map(task => 
          task.id === id ? { ...task, ...data, updatedAt: new Date() } : task
        );
      });

      return { previousTasks };
    },
    onError: (err, variables, context) => {
      // 4. Red de seguridad: Efecto Goma Elástica en caso de error 500 o caída de red
      console.error("Fallo detectado. Ejecutando Rollback Optimista...", err);
      if (context?.previousTasks) {
        queryClient.setQueryData(['tasks-v2', activeWorkspace], context.previousTasks);
      }
    },
    onSettled: () => {
      // 5. Forza revalidación silenciosa tras drenar la cola
      queryClient.invalidateQueries({ queryKey: ['tasks-v2', activeWorkspace] });
    }
  });
}
