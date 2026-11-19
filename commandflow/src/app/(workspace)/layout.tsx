import { ReactNode } from 'react';
import { Sidebar } from '@/shared/ui/sidebar/Sidebar';
import { CommandPalette } from '@/features/command-palette/components/CommandPalette';
import { TaskCreateModal } from '@/features/tasks/components/TaskCreateModal';
import { GlobalFooter } from '@/shared/ui/GlobalFooter';

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col h-screen w-full bg-background overflow-hidden text-foreground">
      <div className="flex flex-1 overflow-hidden min-h-0">
        <Sidebar />
        <main className="flex-1 flex flex-col min-w-0 h-full">
          {children}
        </main>
      </div>
      <GlobalFooter />
      <CommandPalette />
      <TaskCreateModal />
    </div>
  );
}
