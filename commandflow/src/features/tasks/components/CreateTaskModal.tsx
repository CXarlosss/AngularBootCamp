"use client";

import { useState } from 'react';
import { useCreateTaskStore } from '../store/useCreateTaskStore';
import { useCreateTask } from '../api/useCreateTask';
import { useKeyboardShortcuts } from '@/shared/hooks/useKeyboardShortcuts';
import { Input } from '@/shared/ui/input';

export function CreateTaskModal() {
  const { isOpen, setOpen } = useCreateTaskStore();
  const { mutate: createTask } = useCreateTask();
  const [title, setTitle] = useState('');
  
  useKeyboardShortcuts([
    {
      key: 'c',
      action: (e) => {
        if (!isOpen) {
          e.preventDefault();
          setOpen(true);
        }
      },
    },
    {
      key: 'Escape',
      allowInInput: true,
      action: () => {
        if (isOpen) {
          setOpen(false);
          setTitle('');
        }
      },
    }
  ]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    createTask({ 
      title: title.trim(), 
      status: 'todo', 
      priority: 'medium', 
      tags: [],
      dueDate: null,
      orderRank: 'a', // En un sistema real lo calcularíamos con LexoRank
    });
    
    setTitle('');
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh] bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-card border shadow-2xl border-border rounded-xl p-4 animate-in zoom-in-95 duration-200 ring-1 ring-black/5">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <Input 
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="¿Qué necesitas hacer?..."
            className="text-xl h-14 border-none shadow-none focus-visible:ring-0 px-2 bg-transparent"
          />
          <div className="flex justify-between items-center text-xs text-muted-foreground border-t border-border/50 pt-3 px-2">
            <div className="flex gap-4">
              <span className="bg-accent px-2 py-1 rounded">Prioridad: Normal</span>
              <span className="bg-accent px-2 py-1 rounded">Estado: Todo</span>
            </div>
            <div className="flex items-center gap-2">
              <span>Enter para crear</span>
              <kbd className="px-2 py-0.5 text-[10px] bg-muted rounded border border-border">ESC</kbd>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
