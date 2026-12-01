/**
 * The step `saisie/04-verifier`: the choices of the model, checked in code —
 * REM-234, D-16. The contract is `CONTEXT.md`. This file has the shape of the
 * output: the meal as REMI understood it. The code is in `@remi/services`
 * (`server/saisie/verify.ts`).
 *
 * Pure: no I/O and no clock.
 */

import { z } from "zod";

import { defineCodeStep } from "../../../src/step";
import { baseFoodSchema } from "../02-relier/step";
import contract from "./CONTEXT.md";

export const understoodItemSchema = z.object({
  ref: z.string(),
  /** The words of the patient. */
  written: z.string(),
  quantity: z.string().nullable(),
  dish: z.boolean(),
  /** The food of the base, or null: unknown, never safe. */
  food: baseFoodSchema.nullable(),
  /** At most three other foods, for the correction of the patient. */
  alternatives: z.array(baseFoodSchema),
});

export type UnderstoodItem = z.infer<typeof understoodItemSchema>;

export const verificationSchema = z.object({
  items: z.array(understoodItemSchema),
});

export type VerificationOutput = z.infer<typeof verificationSchema>;

/** The inputs that `contract` names. The caller types and gives them. */
export type VerifyInputs = { linked: unknown; choices: unknown };

export const verification = defineCodeStep<VerifyInputs, VerificationOutput>({
  id: "saisie/04-verifier",
  contract,
  schema: verificationSchema,
});
