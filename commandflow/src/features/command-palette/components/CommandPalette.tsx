"use client";

import { Command } from 'cmdk';
import { Search, Plus, CircleCheck, AlertCircle, ArrowUpCircle, MinusCircle, ArrowDownCircle } from 'lucide-react';
import { useCommandStore } from '../store/useCommandStore';
import { useKeyboardShortcuts } from '@/shared/hooks/useKeyboardShortcuts';
import { useTaskUIStore } from '@/features/tasks/store/useTaskUIStore';
import { useCreateTaskStore } from '@/features/tasks/store/useCreateTaskStore';
import { useTasks } from '@/features/tasks/api/useTasks';
import { useUpdateTask } from '@/features/tasks/api/useUpdateTask';
import { useState, useDeferredValue, useMemo } from 'react';
import { useWorkspaceStore } from '@/features/workspaces/store/useWorkspaceStore';
import { Terminal } from 'lucide-react';

function CommandPaletteInner({ onClose }: { onClose: () => void }) {
  const { selectedTaskId, setSelectedTaskId } = useTaskUIStore();
  const setCreateOpen = useCreateTaskStore(state => state.setOpen);
  const { data: tasks } = useTasks();
  const { mutate: updateTask } = useUpdateTask();
  const activeWorkspace = useWorkspaceStore(state => state.activeWorkspace);

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);

  const isAgentMode = search.startsWith('>');
  const agentCommand = search.slice(1).trim();

  // Memorizamos el filtrado y limitamos a 100 nodos para no ahogar a React
  const filteredTasks = useMemo(() => {
    if (!tasks) return [];
    let result = tasks;
    if (deferredSearch) {
      const lower = deferredSearch.toLowerCase();
      result = tasks.filter(t => t.title.toLowerCase().includes(lower) || t.id.toLowerCase().includes(lower));
    }
    return result.slice(0, 100);
  }, [tasks, deferredSearch]);

  // Escape es secuestrado por el enrutador LIFO
  useKeyboardShortcuts([
    {
      key: 'Escape',
      allowInInput: true,
      preventDefault: true,
      action: () => onClose(),
    }
  ]);

  const activeTask = selectedTaskId ? tasks?.find(t => t.id === selectedTaskId) : null;

  return (
    <Command.Dialog 
      open={true} 
      onOpenChange={onClose}
      shouldFilter={false} // Desactivamos el filtro nativo O(N^2) en el DOM
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] bg-background/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="w-full max-w-2xl overflow-hidden bg-card border shadow-2xl border-border rounded-xl ring-1 ring-black/5 animate-in zoom-in-95 duration-200">
        
        <div className="flex items-center px-4 border-b border-border/50">
          <Search className="w-5 h-5 text-muted-foreground mr-3" />
          <Command.Input 
            autoFocus
            value={search}
            onValueChange={setSearch}
            placeholder="Search or run command..." 
            className="flex-1 h-14 bg-transparent outline-none text-foreground placeholder:text-muted-foreground text-lg font-mono"
          />
        </div>
        
        <Command.List className="max-h-[350px] overflow-y-auto p-2 scrollbar-thin">
          <Command.Empty className="p-6 text-center text-sm text-muted-foreground font-mono">
            {isAgentMode ? "Escribe un comando para la IA..." : "No results found."}
          </Command.Empty>

          {isAgentMode ? (
            <Command.Group heading="Terminal de Agentes (Ollama + n8n)" className="px-2 py-2 text-xs font-medium text-muted-foreground">
              {agentCommand && (
                <Command.Item 
                  value={search}
                  onSelect={() => {
                    // Fire-and-forget webhook
                    fetch('http://localhost:5678/webhook/commandflow', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        command: agentCommand,
                        workspaceId: activeWorkspace,
                        taskId: activeTask?.id || null,
                        taskContent: activeTask?.description || null
                      })
                    }).catch(err => console.error("Agent Webhook Error:", err));
                    
                    onClose();
                  }}
                  className="flex items-center px-3 py-3 mt-1 text-sm rounded-lg cursor-pointer aria-selected:bg-blue-500/10 aria-selected:text-blue-500 transition-colors font-mono"
                >
                  <Terminal className="w-4 h-4 mr-3" />
                  Ejecutar IA: <span className="text-foreground ml-1 font-semibold">{agentCommand}</span>
                </Command.Item>
              )}
            </Command.Group>
          ) : (
            <>
              {/* ACCIONES CONTEXTUALES */}
              {activeTask && (
                <Command.Group heading={`Tarea: ${activeTask.title.substring(0, 30)}...`} className="px-2 py-2 text-xs font-medium text-muted-foreground">
                  <Command.Item 
                    value={`completar done ${activeTask.title} ${activeTask.id}`}
                    onSelect={() => {
                      updateTask({ id: activeTask.id, data: { status: activeTask.status === 'done' ? 'todo' : 'done' } });
                      onClose();
                    }}
                    className="flex items-center px-3 py-3 mt-1 text-sm rounded-lg cursor-pointer aria-selected:bg-green-500/10 aria-selected:text-green-600 transition-colors font-mono"
                  >
                    <CircleCheck className="w-4 h-4 mr-3" />
                    Marcar como {activeTask.status === 'done' ? 'Pendiente' : 'Completada'}
                  </Command.Item>
                  
                  <Command.Item 
                    value={`p1 priority urgent ${activeTask.title}`}
                    onSelect={() => { updateTask({ id: activeTask.id, data: { priority: 'urgent' } }); onClose(); }}
                    className="flex items-center px-3 py-3 mt-1 text-sm rounded-lg cursor-pointer aria-selected:bg-red-500/10 aria-selected:text-red-500 transition-colors font-mono"
                  >
                    <AlertCircle className="w-4 h-4 mr-3" /> Set Priority P1 (Urgent)
                  </Command.Item>

                  <Command.Item 
                    value={`p2 priority high ${activeTask.title}`}
                    onSelect={() => { updateTask({ id: activeTask.id, data: { priority: 'high' } }); onClose(); }}
                    className="flex items-center px-3 py-3 mt-1 text-sm rounded-lg cursor-pointer aria-selected:bg-orange-500/10 aria-selected:text-orange-500 transition-colors font-mono"
                  >
                    <ArrowUpCircle className="w-4 h-4 mr-3" /> Set Priority P2 (High)
                  </Command.Item>

                  <Command.Item 
                    value={`p3 priority medium ${activeTask.title}`}
                    onSelect={() => { updateTask({ id: activeTask.id, data: { priority: 'medium' } }); onClose(); }}
                    className="flex items-center px-3 py-3 mt-1 text-sm rounded-lg cursor-pointer aria-selected:bg-primary/10 aria-selected:text-primary transition-colors font-mono"
                  >
                    <MinusCircle className="w-4 h-4 mr-3" /> Set Priority P3 (Medium)
                  </Command.Item>
                </Command.Group>
              )}

              <Command.Group heading="Acciones Globales" className="px-2 py-2 text-xs font-medium text-muted-foreground border-t border-border/50">
                <Command.Item 
                  value="crear nueva tarea create task"
                  onSelect={() => {
                    onClose();
                    setTimeout(() => setCreateOpen(true), 50);
                  }}
                  className="flex items-center px-3 py-3 mt-1 text-sm rounded-lg cursor-pointer aria-selected:bg-primary/10 aria-selected:text-primary transition-colors font-mono"
                >
                  <Plus className="w-4 h-4 mr-3" />
                  Crear nueva tarea...
                  <div className="ml-auto flex gap-1">
                    <kbd className="px-2 py-0.5 text-[10px] bg-muted rounded border border-border">C</kbd>
                  </div>
                </Command.Item>
              </Command.Group>

              {/* BÚSQUEDA DIFUSA DE TAREAS */}
              <Command.Group heading="Ir a Tarea" className="px-2 py-2 text-xs font-medium text-muted-foreground border-t border-border/50">
                {filteredTasks.map(task => (
                  <Command.Item 
                    key={task.id}
                    value={`${task.title} ${task.id.split('-')[0]}`}
                    onSelect={() => {
                      setSelectedTaskId(task.id);
                      onClose();
                    }}
                    className="flex items-center px-3 py-3 mt-1 text-sm rounded-lg cursor-pointer aria-selected:bg-primary/10 aria-selected:text-primary transition-colors font-mono"
                  >
                    <span className="text-muted-foreground/60 mr-3 text-xs w-8">{task.id.split('-')[0]}</span>
                    <span className="truncate">{task.title}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            </>
          )}
        </Command.List>
      </div>
    </Command.Dialog>
  );
}

export function CommandPalette() {
  const { isOpen, setOpen } = useCommandStore();
  
  if (!isOpen) return null;
  
  return <CommandPaletteInner onClose={() => setOpen(false)} />;
}
