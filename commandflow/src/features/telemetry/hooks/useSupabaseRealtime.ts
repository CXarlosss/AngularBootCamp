import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabaseClient } from '@/core/supabase.client';
import { useNetworkPulse } from '@/shared/hooks/useNetworkPulse';
import { Task } from '@/features/tasks/schemas/task.schema';

// Mapeador para reconciliar Postgres (snake_case) con el frontend (camelCase)
const mapToCamelCase = (row: any): Task => ({
  id: row.id,
  title: row.title,
  description: row.description,
  status: row.status,
  priority: row.priority,
  tags: row.tags,
  orderRank: row.order_rank,
  workspaceId: row.workspace_id,
  dueDate: row.due_date ? new Date(row.due_date) : null,
  snoozedUntil: row.snoozed_until ? new Date(row.snoozed_until) : null,
  createdAt: row.created_at ? new Date(row.created_at) : new Date(),
  updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(),
});

export function useSupabaseRealtime() {
  const queryClient = useQueryClient();
  const { isPulsing, triggerPulse } = useNetworkPulse(800);

  useEffect(() => {
    console.log('[REALTIME] Inscribiendo WebSocket a public:tasks');

    const channel = supabaseClient
      .channel('postgres-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        (payload) => {
          // Destello visual instantáneo en el CyberDashboard
          triggerPulse();

          const { new: newRow, old: oldRow, eventType } = payload;
          const workspaceId = newRow?.workspace_id || oldRow?.workspace_id;

          if (!workspaceId) return;

          // Mutación en caliente (Zero Refetches) - Regla de Oro
          queryClient.setQueryData<Task[]>(['tasks-v2', workspaceId], (oldData) => {
            if (!oldData) return oldData;

            if (eventType === 'INSERT') {
               const parsedRow = mapToCamelCase(newRow);
               // Si ya existía por persistencia optimista, no lo duplicamos
               if (oldData.some(t => t.id === parsedRow.id)) return oldData;
               return [...oldData, parsedRow];
            }
            if (eventType === 'UPDATE') {
               const parsedRow = mapToCamelCase(newRow);
               return oldData.map(t => t.id === parsedRow.id ? { ...t, ...parsedRow } : t);
            }
            if (eventType === 'DELETE') {
               return oldData.filter(t => t.id !== oldRow.id);
            }
            return oldData;
          });
        }
      )
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [queryClient, triggerPulse]);

  return { isPulsing };
}
