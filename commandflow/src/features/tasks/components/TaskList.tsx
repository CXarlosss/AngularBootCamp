"use client";

import { useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { 
  DndContext, 
  closestCenter, 
  DragEndEvent, 
  DragStartEvent, 
  PointerSensor, 
  useSensor, 
  useSensors, 
  DragOverlay, 
  defaultDropAnimationSideEffects 
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Task } from '../schemas/task.schema';
import { SortableTaskItem } from './SortableTaskItem';
import { TaskItem } from './TaskItem';
import { useTaskUIStore } from '../store/useTaskUIStore';
import { useTaskShortcuts } from '../hooks/useTaskShortcuts';
import { useUpdateTask } from '../api/useUpdateTask';
import { generateKeyBetween } from '@/shared/lib/lexorank';

export function TaskList({ tasks }: { tasks: Task[] }) {
  const { selectedTaskId, setSelectedTaskId } = useTaskUIStore();
  const { mutate: updateTask } = useUpdateTask();
  
  // Ordenamiento O(1) en el cliente
  const sortedTasks = useMemo(() => [...tasks].sort((a, b) => a.orderRank.localeCompare(b.orderRank)), [tasks]);
  
  useTaskShortcuts(sortedTasks);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  const rowVirtualizer = useVirtualizer({
    count: sortedTasks.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => 44, // Altura ultra-densa estilo Linear
    overscan: 10,
  });

  // El Constraint de 5px permite que los clicks en el TaskItem no se interpreten como Drag
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = sortedTasks.find(t => t.id === active.id);
    if (task) setActiveTask(task);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sortedTasks.findIndex((t) => t.id === active.id);
    const newIndex = sortedTasks.findIndex((t) => t.id === over.id);
    
    // Cálculo seguro del LexoRank
    let newRank = '';
    if (newIndex === 0) {
       newRank = generateKeyBetween(undefined, sortedTasks[0].orderRank);
    } else if (newIndex === sortedTasks.length - 1) {
       newRank = generateKeyBetween(sortedTasks[sortedTasks.length - 1].orderRank, undefined);
    } else {
       const prevTask = sortedTasks[newIndex > oldIndex ? newIndex : newIndex - 1];
       const nextTask = sortedTasks[newIndex > oldIndex ? newIndex + 1 : newIndex];
       newRank = generateKeyBetween(prevTask?.orderRank, nextTask?.orderRank);
    }

    // Mutación optimista en background
    updateTask({ id: active.id as string, data: { orderRank: newRank } });
  };

  const dropAnimationConfig = {
    sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.4' } } }),
  };

  if (sortedTasks.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground/60 p-8 h-full">
        <p className="text-sm font-medium">Ninguna tarea visible</p>
        <p className="text-xs mt-1 opacity-70 font-mono">Pulsa [C] para crear</p>
      </div>
    );
  }

  return (
    <DndContext 
      sensors={sensors} 
      collisionDetection={closestCenter} 
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div 
        ref={scrollContainerRef} 
        className="flex-1 overflow-y-auto w-full outline-none scrollbar-thin" 
        tabIndex={-1} 
        role="listbox"
      >
        <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}>
          <SortableContext items={sortedTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
            {rowVirtualizer.getVirtualItems().map((virtualItem) => {
              const task = sortedTasks[virtualItem.index];
              return (
                <SortableTaskItem 
                  key={task.id}
                  task={task} 
                  isSelected={selectedTaskId === task.id} 
                  onSelect={() => setSelectedTaskId(task.id)} 
                  virtualStyle={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: `${virtualItem.size}px`,
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                />
              );
            })}
          </SortableContext>
        </div>
      </div>
      
      {/* Ghost Element estético al arrastrar */}
      <DragOverlay dropAnimation={dropAnimationConfig}>
        {activeTask ? (
          <div className="shadow-2xl ring-1 ring-border opacity-95 rounded bg-card -rotate-[0.5deg]">
            <TaskItem 
              task={activeTask} 
              isSelected={selectedTaskId === activeTask.id}
              style={{ height: '44px' }}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
