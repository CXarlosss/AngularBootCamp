"use client";

import { useState, useEffect } from 'react';

import { useTasks } from '@/features/tasks/api/useTasks';
import { TaskList } from '@/features/tasks/components/TaskList';
import { TaskFilterBar } from '@/features/tasks/components/TaskFilterBar';
import { TaskDetailSheet } from '@/features/tasks/components/TaskDetailSheet';
import { Loader2 } from 'lucide-react';

function WorkspaceContent() {
  const { data: tasks = [], isLoading, isError } = useTasks();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Hydration mismatch fix: the server always renders isLoading state initially.
  // We force the client to render the same until it's mounted.
  const showLoader = !isMounted || isLoading;

  return (
    <div className="flex flex-col h-full w-full relative">
      <TaskFilterBar />
      
      {showLoader ? (
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin opacity-50" />
        </div>
      ) : isError ? (
        <div className="flex-1 flex flex-col items-center justify-center text-destructive">
          <p>No se pudo sincronizar el espacio de trabajo.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-hidden relative">
          <TaskList tasks={tasks} />
          <TaskDetailSheet />
        </div>
      )}
    </div>
  );
}

import { Suspense } from 'react';

export default function WorkspacePage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin opacity-50" /></div>}>
      <WorkspaceContent />
    </Suspense>
  );
}
