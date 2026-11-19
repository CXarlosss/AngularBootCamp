"use client";

import { Command } from "lucide-react";
import { useKeyboardShortcuts } from "@/shared/hooks/useKeyboardShortcuts";
import { useCommandStore } from "@/features/command-palette/store/useCommandStore";
import { generateMassivePayload } from "@/shared/lib/seed";
import { useQueryClient } from "@tanstack/react-query";
import { useSyncEngine } from "@/features/sync/store/useSyncEngine";
import { useWorkspaceStore } from "@/features/workspaces/store/useWorkspaceStore";
import { useEffect } from "react";

export function GlobalFooter() {
  const toggleCommandPalette = useCommandStore((state) => state.toggle);
  const queryClient = useQueryClient();
  const { queue, isSyncing, processQueue } = useSyncEngine();
  const pendingCount = Object.keys(queue).length;
  
  const activeWorkspace = useWorkspaceStore(state => state.activeWorkspace);
  const setWorkspace = useWorkspaceStore(state => state.setWorkspace);

  // Drenaje automático: intenta sincronizar si hay elementos en la cola
  useEffect(() => {
    if (pendingCount === 0 || isSyncing) return;
    const timer = setTimeout(() => {
      processQueue();
    }, 1500); // 1.5s de debounce
    return () => clearTimeout(timer);
  }, [queue, isSyncing, processQueue, pendingCount]);

  useKeyboardShortcuts([
    {
      key: 'k',
      ctrlOrMeta: true,
      allowInInput: true,
      preventDefault: true,
      action: () => toggleCommandPalette(),
    },
    {
      key: 'z',
      ctrlOrMeta: true,
      allowInInput: false, // Don't steal undo from native inputs!
      preventDefault: true,
      action: () => {
        const action = useSyncEngine.getState().undoLastAction();
        if (action) {
          // Revertimos la UI optimísticamente
          queryClient.setQueryData(['tasks-v2', activeWorkspace], (old: any) => {
            if (!old) return old;
            return old.map((t: any) => t.id === action.id ? { ...t, ...action.previous } : t);
          });
          console.log(`Time Travel: Reverted ${action.id}`);
        }
      }
    },
    {
      key: '1',
      ctrlOrMeta: true,
      action: () => {
        queryClient.removeQueries({ queryKey: ['tasks-v2'] });
        setWorkspace('cargo');
      }
    },
    {
      key: '2',
      ctrlOrMeta: true,
      action: () => {
        queryClient.removeQueries({ queryKey: ['tasks-v2'] });
        setWorkspace('fitcoach');
      }
    },
    {
      key: '3',
      ctrlOrMeta: true,
      action: () => {
        queryClient.removeQueries({ queryKey: ['tasks-v2'] });
        setWorkspace('forge');
      }
    },
    {
      key: '\\',
      ctrlOrMeta: true,
      shift: true,
      preventDefault: true,
      allowInInput: true,
      action: () => {
        console.log("Iniciando inyección masiva de 15,000 AWBs...");
        console.time('Seed 15k V8 Engine');
        const massTasks = generateMassivePayload(15000);
        // Set to current workspace
        const scopedTasks = massTasks.map(t => ({ ...t, workspaceId: activeWorkspace }));
        queryClient.setQueryData(['tasks-v2', activeWorkspace], (old: any) => [...(old || []), ...scopedTasks]);
        console.timeEnd('Seed 15k V8 Engine');
        console.log("Observa la pestaña Application para auditar IndexedDB escribiendo en background.");
      }
    }
  ]);

  const ShortcutKey = ({ keys, label }: { keys: string[], label: string }) => (
    <div className="flex items-center gap-1.5 opacity-80 hover:opacity-100 transition-opacity cursor-default">
      <div className="flex items-center gap-0.5">
        {keys.map((k, i) => (
          <kbd key={i} className="h-[18px] px-1.5 flex items-center justify-center rounded-[4px] bg-secondary/40 border border-border/40 font-mono text-[10px] font-medium text-muted-foreground shadow-sm">
            {k === 'cmd' ? <Command className="w-[10px] h-[10px]" /> : k}
          </kbd>
        ))}
      </div>
      <span className="text-[11px] font-medium text-muted-foreground/80 tracking-tight">{label}</span>
    </div>
  );

  return (
    <footer className="h-8 w-full border-t border-border/40 bg-card flex items-center justify-between px-3 shrink-0 z-30 select-none overflow-hidden">
      <div className="flex items-center gap-5">
        <ShortcutKey keys={['J/K']} label="Focus" />
        <ShortcutKey keys={['↵']} label="Open Details" />
        <ShortcutKey keys={['1-4']} label="Priority" />
        <ShortcutKey keys={['C']} label="Create" />
        <ShortcutKey keys={['cmd', 'K']} label="Command Palette" />
        <ShortcutKey keys={['F']} label="Filters" />
        <ShortcutKey keys={['cmd', '1-3']} label={`Workspace (${activeWorkspace})`} />
      </div>

      <div className="flex items-center gap-2 px-1">
        {isSyncing ? (
          <>
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" />
            <span className="text-[10px] font-mono font-medium tracking-wide text-blue-500 uppercase">
              Syncing...
            </span>
          </>
        ) : pendingCount > 0 ? (
          <>
            <div className="w-1.5 h-1.5 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.4)]" />
            <span className="text-[10px] font-mono font-medium tracking-wide text-orange-500 uppercase">
              Offline Mode ({pendingCount} pending)
            </span>
          </>
        ) : (
          <>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/80 shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
            <span className="text-[10px] font-mono font-medium tracking-wide text-muted-foreground/60 uppercase">
              Offline Mode (0ms delay)
            </span>
          </>
        )}
      </div>
    </footer>
  );
}
