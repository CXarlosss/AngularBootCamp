"use server";

import { z } from "zod";
import { actionClient } from "@/shared/lib/safe-action";
import { TaskSchema, Task } from "../schemas/task.schema";
import { db } from "@/core/db.server";

// Helper para mapear de camelCase (TS) a snake_case (Postgres)
const mapToSnakeCase = (task: Partial<Task>) => ({
  id: task.id,
  title: task.title,
  description: task.description,
  status: task.status,
  priority: task.priority,
  tags: task.tags,
  order_rank: task.orderRank,
  workspace_id: task.workspaceId,
  due_date: task.dueDate?.toISOString(),
  snoozed_until: task.snoozedUntil?.toISOString(),
  created_at: task.createdAt?.toISOString(),
  updated_at: new Date().toISOString()
});

// Helper para mapear de snake_case (Postgres) a camelCase (TS)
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

// Acción de obtención (Working Set)
export const getTasksAction = actionClient
  .schema(z.object({ workspaceId: z.string() }))
  .action(async ({ parsedInput: { workspaceId } }) => {
    const { data, error } = await db
      .from('tasks')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('order_rank', { ascending: true })
      .limit(200);

    if (error) {
      console.error("Supabase GET Error:", error);
      throw new Error("No se pudieron cargar las tareas desde el servidor.");
    }

    return { tasks: (data || []).map(mapToCamelCase) };
  });

// Acción de UPSERT (Idempotente)
export const upsertTaskAction = actionClient
  .schema(TaskSchema)
  .action(async ({ parsedInput: task }) => {
    const dbPayload = mapToSnakeCase(task);

    // UPSERT: Si existe, actualiza; si no, inserta. Clave para arquitecturas Optimisticas.
    const { data, error } = await db
      .from('tasks')
      .upsert(dbPayload, { onConflict: 'id' })
      .select()
      .single();

    if (error) {
      console.error("Supabase UPSERT Error:", error);
      throw new Error("No se pudo persistir la tarea en la base de datos.");
    }

    return { task: mapToCamelCase(data) };
  });

// Acción para Reordenamiento en O(1)
export const reorderTaskAction = actionClient
  .schema(z.object({ id: z.string().uuid(), newOrderRank: z.string() }))
  .action(async ({ parsedInput: { id, newOrderRank } }) => {
    const { data, error } = await db
      .from('tasks')
      .update({ 
        order_rank: newOrderRank, 
        updated_at: new Date().toISOString() 
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error("Supabase Reorder Error:", error);
      throw new Error("Error al guardar el nuevo orden de la tarea.");
    }

    return { task: mapToCamelCase(data) };
  });

// Acción de Actualización Parcial
export const updateTaskAction = actionClient
  .schema(z.object({ id: z.string().uuid(), data: TaskSchema.partial() }))
  .action(async ({ parsedInput: { id, data } }) => {
    const payload = mapToSnakeCase(data);
    delete payload.id; // Evitar actualizar la PK
    
    // Limpiar undefined
    const cleanPayload = Object.fromEntries(
      Object.entries(payload).filter(([_, v]) => v !== undefined)
    );

    const { data: dbData, error } = await db
      .from('tasks')
      .update(cleanPayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error("Supabase UPDATE Error:", error);
      throw new Error("No se pudo actualizar la tarea en la base de datos.");
    }

    return { task: mapToCamelCase(dbData) };
  });

// Acción para Batch Syncing
export const batchUpsertTasksAction = actionClient
  .schema(z.array(TaskSchema.partial().extend({ id: z.string().uuid() })))
  .action(async ({ parsedInput: tasks }) => {
    const payloads = tasks.map(t => {
      const payload = mapToSnakeCase(t);
      return Object.fromEntries(
        Object.entries(payload).filter(([_, v]) => v !== undefined)
      );
    });

    const { data, error } = await db
      .from('tasks')
      .upsert(payloads, { onConflict: 'id' })
      .select();

    if (error) {
      console.error("Supabase BATCH Error:", error);
      throw new Error("Fallo en sincronización por lotes.");
    }

    return { tasks: (data || []).map(mapToCamelCase) };
  });
