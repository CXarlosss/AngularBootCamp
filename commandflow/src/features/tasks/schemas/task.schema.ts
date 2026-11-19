import { z } from "zod";

export const TaskPrioritySchema = z.enum(["urgent", "high", "medium", "low"]);
export const TaskStatusSchema = z.enum(["todo", "in_progress", "done", "archived"]);

export const TaskSchema = z.object({
  id: z.string().uuid("El ID debe ser un UUID válido"),
  title: z.string().min(1, "El título no puede estar vacío").max(255),
  description: z.string().optional(),
  status: TaskStatusSchema.default("todo"),
  priority: TaskPrioritySchema.default("medium"),
  tags: z.array(z.string()).default([]),
  
  dueDate: z.date().nullable().default(null),
  snoozedUntil: z.date().nullable().default(null),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
  orderRank: z.string().default('a'),
  workspaceId: z.string().default('cargo'),
});

export type TaskPriority = z.infer<typeof TaskPrioritySchema>;
export type TaskStatus = z.infer<typeof TaskStatusSchema>;
export type Task = z.infer<typeof TaskSchema>;

export const CreateTaskSchema = TaskSchema.omit({ 
  createdAt: true, 
  updatedAt: true 
});
export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;

export const UpdateTaskSchema = CreateTaskSchema.partial();
export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>;
