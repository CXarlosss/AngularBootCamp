import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CreateTaskInput, Task } from '../schemas/task.schema';
import { generateId } from '@/shared/lib/id';
import { upsertTaskAction } from '../actions/task.actions';

export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (task: CreateTaskInput) => {
      const fullTask = {
        ...task,
        id: task.id || generateId(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const result = await upsertTaskAction(fullTask as Task);
      if (result?.serverError || result?.validationErrors) {
        throw new Error(result.serverError ?? "Datos inválidos");
      }
      return result?.data?.task as Task;
    },
    
    onMutate: async (newTaskParams: CreateTaskInput) => {
      await queryClient.cancelQueries({ queryKey: ['tasks-v2'] });
      const previousTasks = queryClient.getQueryData<Task[]>(['tasks-v2']);

      const finalTask: Task = {
        ...newTaskParams,
        id: generateId(), 
        status: newTaskParams.status ?? 'todo',
        priority: newTaskParams.priority ?? 'medium',
        tags: newTaskParams.tags ?? [],
        dueDate: newTaskParams.dueDate ?? null,
        snoozedUntil: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        orderRank: newTaskParams.orderRank ?? 'a', 
      };

      queryClient.setQueryData<Task[]>(['tasks-v2'], (old) => {
        return old ? [finalTask, ...old] : [finalTask];
      });

      return { previousTasks };
    },
    onError: (err, variables, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(['tasks-v2'], context.previousTasks);
      }
    }
  });
}
