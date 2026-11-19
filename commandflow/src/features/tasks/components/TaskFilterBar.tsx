"use client";

import { useTaskFilters } from '../hooks/useTaskFilters';
import { Search, X } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { Input } from '@/shared/ui/input'; 
import { Button } from '@/shared/ui/button';

export function TaskFilterBar() {
  const [filters, setFilters] = useTaskFilters();
  
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters({ q: e.target.value || null });
  };

  const toggleStatusFilter = (status: string) => {
    const currentStatuses = filters.status || [];
    const newStatuses = currentStatuses.includes(status)
      ? currentStatuses.filter(s => s !== status)
      : [...currentStatuses, status];
    setFilters({ status: newStatuses.length > 0 ? newStatuses : null });
  };

  const hasActiveFilters = !!filters.q || (filters.status && filters.status.length > 0) || (filters.priority && filters.priority.length > 0);

  return (
    <div className="flex items-center gap-4 px-4 py-3 border-b border-border/50 bg-background/95 sticky top-0 z-10 w-full">
      <div className="relative w-64">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Buscar tareas..."
          value={filters.q || ''}
          onChange={handleSearchChange}
          className="pl-9 h-8"
        />
      </div>

      <div className="flex items-center gap-2">
        {(['todo', 'in_progress', 'done'] as const).map((status) => {
          const isActive = filters.status?.includes(status);
          return (
            <button
              key={status}
              onClick={() => toggleStatusFilter(status)}
              className={cn(
                "px-2.5 py-1 text-xs rounded-md border",
                isActive ? "bg-primary text-primary-foreground" : "bg-transparent text-muted-foreground"
              )}
            >
              {status.replace('_', ' ')}
            </button>
          );
        })}
      </div>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={() => setFilters({ q: null, status: null, priority: null })} className="ml-auto">
          <X className="w-3.5 h-3.5 mr-1" /> Limpiar
        </Button>
      )}
    </div>
  );
}
