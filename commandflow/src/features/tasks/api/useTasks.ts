import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTaskFilters } from '../hooks/useTaskFilters';
import { Task } from '../schemas/task.schema';
import { getTasksAction } from '../actions/task.actions';
import { useWorkspaceStore } from '@/features/workspaces/store/useWorkspaceStore';

export function useTasks() {
  const [filters] = useTaskFilters();
  const activeWorkspace = useWorkspaceStore(state => state.activeWorkspace);

  const filterAndSortTasks = useCallback((data: Task[]) => {
    const filtered = data.filter((task) => {
      if (filters.q && !task.title.toLowerCase().includes(filters.q.toLowerCase())) return false;
      if (filters.status && filters.status.length > 0 && !filters.status.includes(task.status)) return false;
      if (filters.priority && filters.priority.length > 0 && !filters.priority.includes(task.priority)) return false;
      return true;
    });

    return filtered.sort((a, b) => a.orderRank.localeCompare(b.orderRank));
  }, [filters.q, filters.status, filters.priority]);

  return useQuery({
    queryKey: ['tasks-v2', activeWorkspace],
    queryFn: async () => {
      const result = await getTasksAction({ workspaceId: activeWorkspace });
      if (result?.data?.tasks) {
        return result.data.tasks as Task[];
      }
      throw new Error(result?.serverError || "Fallo al obtener tareas");
    },
    select: filterAndSortTasks,
  });
}
