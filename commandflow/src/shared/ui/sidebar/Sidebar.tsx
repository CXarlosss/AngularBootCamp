"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Box } from 'lucide-react';
import { useSidebarStore } from './useSidebarStore';
import { useKeyboardShortcuts } from '@/shared/hooks/useKeyboardShortcuts';
import { cn } from '@/shared/lib/utils';
import { useTaskFilters } from '@/features/tasks/hooks/useTaskFilters';

const NAVIGATION_ITEMS = [
  { id: 'inbox', label: 'Inbox', shortcut: 'G I', href: '/inbox' },
  { id: 'mytasks', label: 'My Tasks', shortcut: 'G T', href: '/' },
  { id: 'backlog', label: 'Backlog', shortcut: 'G B', href: '/backlog' },
  { id: 'activity', label: 'Activity', shortcut: 'G A', href: '/activity' },
];

const FILTER_ITEMS = [
  { id: 'urgent', label: 'Urgent', shortcut: 'F U', priority: 'urgent' },
  { id: 'review', label: 'Needs Review', shortcut: 'F R', status: 'review' },
];

export function Sidebar() {
  const pathname = usePathname();
  const { isCollapsed, toggleSidebar } = useSidebarStore();
  const [filters, setFilters] = useTaskFilters();
  const [isMounted, setIsMounted] = useState(false);

  // Buffer simple para atajos secuenciales (ej. "f u")
  const [keyBuffer, setKeyBuffer] = useState<string>('');

  useKeyboardShortcuts([
    {
      key: '\\',
      ctrlOrMeta: true,
      preventDefault: true,
      action: () => toggleSidebar(),
    },
    {
      key: 'f',
      allowInInput: false,
      action: () => setKeyBuffer('f'),
    },
    {
      key: 'u',
      allowInInput: false,
      action: () => {
        if (keyBuffer === 'f') {
          setFilters({ priority: ['urgent'], status: null });
          setKeyBuffer('');
        }
      }
    },
    {
      key: 'r',
      allowInInput: false,
      action: () => {
        if (keyBuffer === 'f') {
          setFilters({ status: ['review'], priority: null });
          setKeyBuffer('');
        }
      }
    },
    {
      key: 'Escape',
      action: () => setKeyBuffer(''),
    }
  ]);

  // Limpiar el buffer si pasan 1000ms
  useEffect(() => {
    if (keyBuffer) {
      const t = setTimeout(() => setKeyBuffer(''), 1000);
      return () => clearTimeout(t);
    }
  }, [keyBuffer]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <aside className="w-[240px] h-full bg-background border-r border-border/40 hidden md:block flex-shrink-0" />;
  }

  return (
    <aside
      aria-expanded={!isCollapsed}
      className={cn(
        "relative h-full bg-background border-r border-border/40 flex flex-col transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] flex-shrink-0 z-20",
        isCollapsed ? "w-0 overflow-hidden border-none" : "w-[240px]"
      )}
    >
      <div className="flex items-center h-14 px-5 shrink-0">
        <div className="flex items-center gap-2">
          <Box className="w-4 h-4 text-primary" />
          <span className="font-semibold tracking-tight text-foreground/90 text-sm">
            CommandFlow
          </span>
          <span className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-medium ml-2 border border-emerald-500/20">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Local-First
          </span>
        </div>
      </div>

      <div className="px-5 py-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/40 font-semibold">
          PANEL IZQUIERDO
        </span>
      </div>

      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto overflow-x-hidden scrollbar-none">
        {NAVIGATION_ITEMS.map((item) => {
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "group flex items-center justify-between h-[30px] px-2 rounded-md text-[13px] font-medium transition-colors outline-none relative",
                isActive 
                  ? "bg-accent/40 text-foreground" 
                  : "text-muted-foreground hover:bg-accent/30 hover:text-foreground"
              )}
            >
              <div className="flex items-center gap-2">
                {isActive ? (
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0 absolute left-2" />
                ) : null}
                <span className={cn("truncate", isActive ? "pl-4" : "pl-4")}>{item.label}</span>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground/50 tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                [ {item.shortcut} ]
              </span>
            </Link>
          );
        })}

        <div className="pt-6 pb-2 px-2">
          <span className="text-[12px] text-muted-foreground/60 font-medium">
            Filters
          </span>
        </div>

        {FILTER_ITEMS.map((item) => {
          const isActive = 
            (item.priority && filters.priority?.includes(item.priority)) ||
            (item.status && filters.status?.includes(item.status));

          // Construimos el deep-link basado en Nuqs state format
          const href = item.priority 
            ? `/?priority=${item.priority}` 
            : `/?status=${item.status}`;

          return (
            <Link
              key={item.id}
              href={href}
              className={cn(
                "group flex items-center justify-between h-[30px] px-2 rounded-md text-[13px] font-medium transition-colors outline-none relative",
                isActive 
                  ? "bg-accent/40 text-foreground" 
                  : "text-muted-foreground hover:bg-accent/30 hover:text-foreground"
              )}
            >
              <div className="flex items-center gap-2">
                {isActive ? (
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0 absolute left-2" />
                ) : null}
                <span className={cn("truncate", isActive ? "pl-4" : "pl-4")}>{item.label}</span>
              </div>
              <span className={cn(
                "font-mono text-[11px] text-muted-foreground/50 tracking-widest transition-opacity",
                keyBuffer === 'f' && item.shortcut.startsWith('F ') ? "opacity-100 text-blue-500" : "opacity-0 group-hover:opacity-100"
              )}>
                [ {item.shortcut} ]
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
