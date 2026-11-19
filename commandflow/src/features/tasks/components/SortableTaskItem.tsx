"use client";

import { useSortable } from '@dnd-kit/sortable';
import { Task } from '../schemas/task.schema';
import { TaskItem } from './TaskItem';

interface SortableTaskItemProps {
  task: Task;
  isSelected: boolean;
  onSelect: () => void;
  virtualStyle: React.CSSProperties;
}

export function SortableTaskItem({ task, isSelected, onSelect, virtualStyle }: SortableTaskItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ 
    id: task.id 
  });

  // Fusionamos de forma segura el desplazamiento de virtualización con la animación de drag
  const yOffset = virtualStyle.transform?.replace('translateY(', '').replace('px)', '') || '0';
  
  const style: React.CSSProperties = {
    ...virtualStyle,
    transform: transform 
      ? `translate3d(0, calc(${yOffset}px + ${transform.y}px), 0)`
      : virtualStyle.transform,
    transition: transition || undefined,
    zIndex: isDragging ? 99 : 1,
    opacity: isDragging ? 0 : 1, // Ocultamos el original mientras se arrastra (DragOverlay muestra la copia)
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      {...listeners} 
      onClick={onSelect}
    >
      <TaskItem 
        task={task} 
        isSelected={isSelected} 
      />
    </div>
  );
}
