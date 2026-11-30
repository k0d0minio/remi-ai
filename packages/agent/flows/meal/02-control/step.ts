/**
 * The step `meal/02-control`: the checks of the reply, in code — REM-212, D-16
 * and D-30. The contract is `CONTEXT.md`. This file has the shape of the
 * output. The checks are in `@remi/services` (`server/meals/suggest.ts`): they
 * read the compatibility gate, which this package does not know.
 *
 * Pure: no I/O and no clock.
 */

import { z } from "zod";

import { defineCodeStep } from "../../../src/step";
import contract from "./CONTEXT.md";

/**
 * The same three kinds as `mealImprovementKinds` of `@remi/services/shared`.
 * The caller gives one to the other in both directions, so the typecheck fails
 * when the two lists differ.
 */
const improvementKinds = ["add", "replace", "remove"] as const;

/** The statuses of an improvement, as `MealImprovement` of `@remi/services/shared`. */
export const improvementStatuses = [
  "shown",
  "aligned",
  "withheld",
  "repeated",
  "no_protocol",
  "address_alert",
] as const;

export const mealControlSchema = z.object({
  status: z.enum(["unclear", "answered"]),
  toCheck: z.array(z.string()),
  goodPoints: z.array(z.string()),
  improvement: z
    .object({
      status: z.enum(improvementStatuses),
      kind: z.enum(improvementKinds).nullable(),
      food: z.string().nullable(),
      replaces: z.string().nullable(),
      explanation: z.string().nullable(),
      basis: z.string().nullable(),
    })
    .nullable(),
});

export type MealControlOutput = z.infer<typeof mealControlSchema>;

/** The inputs that `contract` names. The caller types and gives them. */
export type MealControlInputs = {
  reply: unknown;
  meal: string;
  safety: unknown;
  basis: unknown;
  refused: unknown;
  today: string;
};

export const mealControl = defineCodeStep<MealControlInputs, MealControlOutput>(
  {
    id: "meal/02-control",
    contract,
    schema: mealControlSchema,
  },
);
