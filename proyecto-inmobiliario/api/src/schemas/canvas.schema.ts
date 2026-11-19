import { z } from 'zod';

export const PropertyCardSchema = z.object({
  id: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number().optional(),
  height: z.number().optional(),
  title: z.string().min(1),
  price: z.number().nonnegative(),
  yieldRate: z.number(),
  isDragging: z.boolean().optional(),
  zIndex: z.number().optional(),
  isWinner: z.boolean().optional(),
  property: z.any().optional(), // Referencia a la propiedad real
});

export const StickyNoteSchema = z.object({
  id: z.string(),
  x: z.number(),
  y: z.number(),
  text: z.string(),
  color: z.string().optional(),
  author: z.string().optional(),
  createdAt: z.number().optional(),
  isDragging: z.boolean().optional(),
  zIndex: z.number().optional(),
});

export const ViewportSchema = z.object({
  stageScale: z.number().positive(),
  stageX: z.number(),
  stageY: z.number(),
});

export const OverlayModeSchema = z.object({
  active: z.boolean(),
  splitPosition: z.number(),
  opacity: z.number(),
});

export const UpdateCanvasPayloadSchema = z.object({
  cards: z.array(PropertyCardSchema),
  notes: z.array(StickyNoteSchema),
  viewport: ViewportSchema.optional(),
  overlayMode: OverlayModeSchema.optional(),
  version: z.number().int().nonnegative().optional(),
});

export type UpdateCanvasDTO = z.infer<typeof UpdateCanvasPayloadSchema>;
