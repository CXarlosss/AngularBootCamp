import { useKeyboardShortcuts } from '@/shared/hooks/useKeyboardShortcuts';
import { useTaskUIStore } from '../store/useTaskUIStore';
import { useCommandStore } from '@/features/command-palette/store/useCommandStore';
import { useUpdateTask } from '../api/useUpdateTask';
import { Task } from '../schemas/task.schema';
import { useCreateTaskStore } from '../store/useCreateTaskStore';
import { generateKeyBetween } from '@/shared/lib/lexorank';

export function useTaskShortcuts(tasks: Task[]) {
  const { selectedTaskId, setSelectedTaskId, openDetailPanel } = useTaskUIStore();
  const isCommandOpen = useCommandStore(state => state.isOpen);
  const setCreateOpen = useCreateTaskStore(state => state.setOpen);
  
  const { mutate: updateTask } = useUpdateTask();
  const taskIds = tasks.map(t => t.id);

  useKeyboardShortcuts([
    {
      key: 'c',
      allowInInput: false,
      action: (e) => {
        if (!isCommandOpen) {
          e.preventDefault();
          setCreateOpen(true);
        }
      },
    },
    {
      key: 'Enter',
      action: () => {
        if (selectedTaskId && !isCommandOpen) {
          openDetailPanel(selectedTaskId);
        }
      },
    },
    {
      key: 'j',
      action: () => {
        if (isCommandOpen || taskIds.length === 0) return;
        const currentIndex = taskIds.indexOf(selectedTaskId || '');
        const nextIndex = Math.min(currentIndex + 1, taskIds.length - 1);
        setSelectedTaskId(currentIndex === -1 ? taskIds[0] : taskIds[nextIndex]);
      }
    },
    {
      key: 'k',
      action: () => {
        if (isCommandOpen || taskIds.length === 0) return;
        const currentIndex = taskIds.indexOf(selectedTaskId || '');
        const prevIndex = Math.max(currentIndex - 1, 0);
        setSelectedTaskId(currentIndex <= 0 ? taskIds[0] : taskIds[prevIndex]);
      }
    },
    {
      key: 'k',
      shift: true,
      action: () => {
        if (isCommandOpen || taskIds.length < 2 || !selectedTaskId) return;
        const currentIndex = taskIds.indexOf(selectedTaskId);
        if (currentIndex <= 0) return; // Ya está arriba del todo

        // Se moverá entre currentIndex - 2 y currentIndex - 1
        const prevRank = currentIndex >= 2 ? tasks[currentIndex - 2].orderRank : undefined;
        const nextRank = tasks[currentIndex - 1].orderRank;
        
        const newRank = generateKeyBetween(prevRank, nextRank);
        updateTask({ id: selectedTaskId, data: { orderRank: newRank } });
      }
    },
    {
      key: 'j',
      shift: true,
      action: () => {
        if (isCommandOpen || taskIds.length < 2 || !selectedTaskId) return;
        const currentIndex = taskIds.indexOf(selectedTaskId);
        if (currentIndex === -1 || currentIndex === taskIds.length - 1) return; // Ya está al final

        // Se moverá entre currentIndex + 1 y currentIndex + 2
        const prevRank = tasks[currentIndex + 1].orderRank;
        const nextRank = currentIndex + 2 < taskIds.length ? tasks[currentIndex + 2].orderRank : undefined;
        
        const newRank = generateKeyBetween(prevRank, nextRank);
        updateTask({ id: selectedTaskId, data: { orderRank: newRank } });
      }
    },
    {
      key: 'e',
      action: () => {
        if (isCommandOpen || !selectedTaskId) return;
        const task = tasks.find(t => t.id === selectedTaskId);
        if (!task) return;
        const newStatus = task.status === 'done' ? 'todo' : 'done';
        updateTask({ id: selectedTaskId, data: { status: newStatus } });
      }
    },
    {
      key: 'Escape',
      allowInInput: true,
      action: () => {
        setSelectedTaskId(null);
      }
    },
    {
      key: '/',
      preventDefault: true,
      action: () => {
        const searchInput = document.querySelector('input[placeholder="Buscar tareas..."]') as HTMLInputElement;
        if (searchInput) {
          searchInput.focus();
        }
      }
    }
  ]);
}
