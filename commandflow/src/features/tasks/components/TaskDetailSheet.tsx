"use client";

import { useTaskUIStore } from '../store/useTaskUIStore';
import { useTasks } from '../api/useTasks';
import { useUpdateTask } from '../api/useUpdateTask';
import { useKeyboardShortcuts } from '@/shared/hooks/useKeyboardShortcuts';
import { X, Calendar, AlertCircle } from 'lucide-react';
import { TaskPriority, TaskStatus } from '../schemas/task.schema';

import { TaskMarkdownEditor } from './TaskMarkdownEditor';

export function TaskDetailSheet() {
  const { selectedTaskId, isDetailPanelOpen, closeDetailPanel } = useTaskUIStore();
  const { data: tasks = [] } = useTasks();
  const { mutate: updateTask } = useUpdateTask();

  const task = tasks.find((t) => t.id === selectedTaskId);

  // Escucha de Escape para cerrar el panel sin recargar
  useKeyboardShortcuts([
    {
      key: 'Escape',
      allowInInput: true,
      action: () => {
        if (isDetailPanelOpen) closeDetailPanel();
      },
    },
  ]);

  if (!isDetailPanelOpen || !task) return null;

  const handleTitleChange = (newTitle: string) => {
    if (newTitle.trim() && newTitle !== task.title) {
      updateTask({ id: task.id, data: { title: newTitle } });
    }
  };

  const handleDescriptionChange = (newDesc: string) => {
    updateTask({ id: task.id, data: { description: newDesc } });
  };

  return (
    <div className="absolute inset-y-0 right-0 z-40 flex justify-end bg-background/20 backdrop-blur-[2px]">
      <div className="w-full sm:w-[320px] h-full bg-card/95 border-l border-border/40 shadow-2xl flex flex-col p-6 animate-in slide-in-from-right duration-200">
        
        {/* Header: ID & Title */}
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-start">
            <span className="font-mono text-[12px] text-muted-foreground/60 tracking-wider uppercase">
              {task.id.slice(0, 7)}
            </span>
            <button
              onClick={closeDetailPanel}
              className="p-1 -mt-1 -mr-1 rounded-md text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            defaultValue={task.title}
            onBlur={(e) => handleTitleChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            className="w-full text-lg font-semibold bg-transparent border-none outline-none focus:ring-0 text-foreground/90 placeholder:text-muted-foreground/50 leading-tight tracking-tight"
            placeholder="Título de la tarea..."
          />
        </div>

        {/* Technical Metadata (Compact Monospace) */}
        <div className="flex flex-col gap-1.5 mt-6 font-mono text-[11px] text-muted-foreground/70 tracking-tight leading-snug">
          <div>State: <span className="text-foreground/90 capitalize">{task.status.replace('_', ' ')}</span></div>
          <div>Priority: <span className="text-foreground/90 capitalize">{task.priority}</span></div>
          <div>Author: <span className="text-foreground/90">@dev_lead</span></div>
          <div>RTT: <span className="text-foreground/90">0ms (IndexedDB Local)</span></div>
        </div>

        {/* Description & Details (TipTap Headless Editor) */}
        <div className="flex-1 mt-6 flex flex-col min-h-0">
          <TaskMarkdownEditor 
            initialContent={task.description || ''} 
            onUpdate={handleDescriptionChange} 
          />
        </div>
      </div>
    </div>
  );
}
