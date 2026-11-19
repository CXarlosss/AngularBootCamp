"use client";

import { memo, useCallback } from 'react';
import { format } from 'date-fns';
import { 
  CheckCircle2, 
  Circle, 
  AlertCircle, 
  ArrowUp, 
  Minus, 
  ArrowDown, 
  Calendar 
} from 'lucide-react';
import { Task, TaskPriority } from '../schemas/task.schema';
import { useUpdateTask } from '../api/useUpdateTask';
import { useTaskUIStore } from '../store/useTaskUIStore';
import { cn } from '@/shared/lib/utils';

interface TaskItemProps {
  task: Task;
  isSelected: boolean;
  style?: React.CSSProperties;
}

const PRIORITY_MAP: Record<TaskPriority, { icon: React.ElementType; color: string; label: string }> = {
  urgent: { icon: AlertCircle, color: 'text-red-400 bg-red-500/10 border-red-500/20', label: 'Urgente' },
  high: { icon: ArrowUp, color: 'text-orange-400 bg-orange-500/10 border-orange-500/20', label: 'Alta' },
  medium: { icon: Minus, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20', label: 'Media' },
  low: { icon: ArrowDown, color: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20', label: 'Baja' },
};

export const TaskItem = memo(({ task, isSelected, style }: TaskItemProps) => {
  const isCompleted = task.status === 'done';
  const { mutate: updateTask } = useUpdateTask();
  const { openDetailPanel } = useTaskUIStore();
  
  const priorityConfig = PRIORITY_MAP[task.priority];
  const PriorityIcon = priorityConfig.icon;

  const handleToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    updateTask({
      id: task.id,
      data: { status: isCompleted ? 'todo' : 'done' },
    });
  }, [task.id, isCompleted, updateTask]);

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !isCompleted;

  return (
    <div
      style={style}
      role="option"
      aria-selected={isSelected}
      onDoubleClick={() => openDetailPanel(task.id)}
      className={cn(
        "group relative flex items-center gap-3 px-4 h-[44px] text-sm select-none border-b border-border/40 transition-colors duration-75",
        "hover:bg-accent/30 cursor-pointer",
        isSelected && "bg-accent/30 ring-1 ring-inset ring-blue-500/30 before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:bg-blue-500 before:rounded-r z-10 shadow-sm",
        isCompleted && "opacity-50"
      )}
    >
      {/* Botón de Completar */}
      <button
        onClick={handleToggle}
        aria-label={isCompleted ? "Reabrir tarea" : "Completar tarea"}
        className="flex-shrink-0 text-muted-foreground/60 hover:text-foreground transition-colors focus:outline-none"
      >
        {isCompleted ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-500 transition-transform active:scale-90" />
        ) : (
          <Circle className="w-4 h-4 transition-transform active:scale-90" />
        )}
      </button>

      {/* ID Corto monocromático */}
      <span className="font-mono text-[11px] text-muted-foreground/40 w-11 flex-shrink-0">
        {task.id.slice(0, 5)}
      </span>

      {/* Título de la tarea */}
      <span className={cn(
        "flex-1 truncate font-normal tracking-tight text-foreground/90",
        isCompleted && "line-through text-muted-foreground"
      )}>
        {task.title}
      </span>

      {/* Metadatos laterales */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Fecha de entrega */}
        {task.dueDate && (
          <div className={cn(
            "flex items-center gap-1 text-[11px] font-mono px-1.5 py-0.5 rounded",
            isOverdue ? "text-red-400 bg-red-500/10" : "text-muted-foreground/70"
          )}>
            <Calendar className="w-3 h-3" />
            <span>{format(new Date(task.dueDate), 'd MMM')}</span>
          </div>
        )}

        {/* Badge de Prioridad */}
        <div 
          className={cn(
            "flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium tracking-wide",
            priorityConfig.color
          )}
          title={`Prioridad: ${priorityConfig.label}`}
        >
          <PriorityIcon className="w-3 h-3" />
          <span className="hidden sm:inline capitalize">{priorityConfig.label}</span>
        </div>
      </div>
    </div>
  );
});

TaskItem.displayName = "TaskItem";
