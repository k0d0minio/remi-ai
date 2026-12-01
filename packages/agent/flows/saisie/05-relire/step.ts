/**
 * The step `saisie/05-relire`: « J'ai compris : … », and the patient confirms
 * — REM-234, design §5.2. A step of the kind `person`. The contract is
 * `CONTEXT.md`. This file has the shape of the answer of the patient and of the
 * confirmed meal (`NormalizedMeal`). The code is in `@remi/services`
 * (`server/saisie/confirm.ts`).
 *
 * Pure: no I/O and no clock.
 */

import { z } from "zod";

import { defineCodeStep } from "../../../src/step";
import { baseFoodSchema } from "../02-relier/step";
import contract from "./CONTEXT.md";

/** The answer of the patient for one item. */
export const itemAnswerSchema = z.object({
  ref: z.string(),
  /** `keep`: the food that REMI understood. `food`: one of its alternatives. */
  action: z.enum(["keep", "food", "remove"]),
  /** For `food`: the id of the alternative. */
  food: z.string().nullable(),
});

export type ItemAnswer = z.infer<typeof itemAnswerSchema>;

export const normalizedItemSchema = z.object({
  /** The words of the patient. */
  written: z.string(),
  quantity: z.string().nullable(),
  dish: z.boolean(),
  /** The food of the base, or null: unknown, never safe. */
  food: baseFoodSchema.nullable(),
});

export type NormalizedItem = z.infer<typeof normalizedItemSchema>;

/** The confirmed meal: the one input of the suggestion about the foods. */
export const normalizedMealSchema = z.object({
  items: z.array(normalizedItemSchema),
});

export type NormalizedMeal = z.infer<typeof normalizedMealSchema>;

/** The inputs that `contract` names. The caller types and gives them. */
export type ReviewInputs = { understood: unknown; answer: unknown };

export const review = defineCodeStep<ReviewInputs, NormalizedMeal>({
  id: "saisie/05-relire",
  contract,
  schema: normalizedMealSchema,
});
