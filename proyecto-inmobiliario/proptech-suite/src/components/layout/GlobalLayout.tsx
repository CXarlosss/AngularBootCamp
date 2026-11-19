import React from 'react';
import { Outlet } from 'react-router-dom';
import { SuiteHeader } from './SuiteHeader';
import { CommandPalette } from './CommandPalette';

export const GlobalLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col selection:bg-indigo-500/30">
      <SuiteHeader />
      <main className="flex-1 relative w-full h-[calc(100vh-64px)]">
        <Outlet />
      </main>
      <CommandPalette />
    </div>
  );
};
