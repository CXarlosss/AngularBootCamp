import { z } from 'zod';

export const UpdateCanvasPayloadSchema = z.object({
  version: z.number().optional(),
  viewport: z.object({
    stageScale: z.number(),
    stageX: z.number(),
    stageY: z.number(),
  }),
  cards: z.array(z.any()),
  notes: z.array(z.any()),
});

export const CreateProjectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export const UpdateMortgageScenarioSchema = z.object({
  propertyPrice: z.number(),
  downPayment: z.number(),
  loanTermYears: z.number(),
  interestRate: z.number(),
  region: z.string(),
  monthlyExpenses: z.number().default(0),
  expectedRent: z.number().default(0),
  earlyPayment: z.any().optional(),
});

export const UpdateRenovationBudgetSchema = z.object({
  qualityTier: z.enum(['standard', 'premium', 'luxury']),
  contingencyPct: z.number().default(10.0),
  items: z.array(z.any()),
  totalCapex: z.number(),
  estimatedArv: z.number(),
});
