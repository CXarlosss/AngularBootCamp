"use client";

import { useState, useRef, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useCreateTaskStore } from '../store/useCreateTaskStore';
import { useCreateTask } from '../api/useCreateTask';
import { TaskPriority, TaskStatus } from '../schemas/task.schema';
import { cn } from '@/shared/lib/utils';
import { Flag, Circle, Calendar } from 'lucide-react';

export function TaskCreateModal() {
  const { isOpen, setOpen } = useCreateTaskStore();
  const { mutate: createTask } = useCreateTask();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');

  const titleRef = useRef<HTMLInputElement>(null);

  // Auto-focus al abrir
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => titleRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setPriority('medium');
    setStatus('todo');
  };

  const handleOpenChange = (open: boolean) => {
    setOpen(open);
    if (!open) resetForm();
  };

  const handleSave = (keepOpen: boolean) => {
    if (!title.trim()) return;

    createTask({
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      status,
      tags: [],
      dueDate: null,
      orderRank: 'a', // En un entorno real se calcularía el index
    });

    if (keepOpen) {
      resetForm();
      setTimeout(() => titleRef.current?.focus(), 10);
    } else {
      setOpen(false);
      resetForm();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (e.metaKey || e.ctrlKey) {
        e.preventDefault();
        handleSave(false);
      } else if (e.shiftKey) {
        e.preventDefault();
        handleSave(true);
      }
    }
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-background/40 backdrop-blur-sm animate-in fade-in duration-200" />
        <Dialog.Content 
          onKeyDown={handleKeyDown}
          className="fixed left-[50%] top-[25%] z-[100] w-full max-w-2xl translate-x-[-50%] translate-y-[-25%] bg-card border border-border shadow-2xl rounded-xl overflow-hidden animate-in zoom-in-95 duration-200 outline-none"
        >
          <div className="flex flex-col">
            <input
              ref={titleRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título de la tarea..."
              className="w-full h-14 px-4 text-lg bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground/60"
            />
            
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descripción (opcional)..."
              className="w-full px-4 py-2 min-h-[80px] bg-transparent border-none outline-none resize-none text-sm text-foreground/80 placeholder:text-muted-foreground/40"
            />

            <div className="flex items-center justify-between px-4 py-3 bg-secondary/30 border-t border-border/50 text-xs">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                  <Flag className="w-3.5 h-3.5" />
                  <select 
                    value={priority} 
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="bg-transparent outline-none cursor-pointer appearance-none"
                  >
                    <option value="urgent" className="bg-background">Urgente</option>
                    <option value="high" className="bg-background">Alta</option>
                    <option value="medium" className="bg-background">Media</option>
                    <option value="low" className="bg-background">Baja</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                  <Circle className="w-3.5 h-3.5" />
                  <select 
                    value={status} 
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="bg-transparent outline-none cursor-pointer appearance-none"
                  >
                    <option value="todo" className="bg-background">Por hacer</option>
                    <option value="in_progress" className="bg-background">En progreso</option>
                    <option value="done" className="bg-background">Completada</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 text-muted-foreground/60">
                <span className="flex items-center gap-1">
                  <kbd className="font-mono bg-muted px-1 rounded text-[10px] border border-border">⌘</kbd> 
                  <kbd className="font-mono bg-muted px-1 rounded text-[10px] border border-border">↵</kbd> Crear
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="font-mono bg-muted px-1 rounded text-[10px] border border-border">⇧</kbd> 
                  <kbd className="font-mono bg-muted px-1 rounded text-[10px] border border-border">↵</kbd> Crear y nueva
                </span>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
