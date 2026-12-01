/**
 * The step `saisie/02-relier`: each item to the foods of the base, in code —
 * REM-234. The contract is `CONTEXT.md`. This file has the shape of the
 * output. The code is in `@remi/services` (`server/saisie/link.ts`): it reads
 * the lexicon of the compatibility gate, which this package does not know.
 *
 * Pure: no I/O and no clock.
 */

import { z } from "zod";

import { defineCodeStep } from "../../../src/step";
import contract from "./CONTEXT.md";

/** A food of the base: its id (`lex:…` or `ciqual:…`) and its name. */
export const baseFoodSchema = z.object({ id: z.string(), name: z.string() });

export type BaseFood = z.infer<typeof baseFoodSchema>;

export const linkStatuses = ["linked", "ambiguous", "unknown"] as const;

export const linkedItemSchema = z.object({
  /** `I1`, `I2`… in the order of the text. */
  ref: z.string(),
  /** The words of the patient. */
  written: z.string(),
  quantity: z.string().nullable(),
  dish: z.boolean(),
  status: z.enum(linkStatuses),
  /** The id of the food for a linked item, else null. */
  link: z.string().nullable(),
  /** The foods that can match, best first. */
  candidates: z.array(baseFoodSchema),
});

export type LinkedItem = z.infer<typeof linkedItemSchema>;

export const linkingSchema = z.object({ items: z.array(linkedItemSchema) });

export type LinkingOutput = z.infer<typeof linkingSchema>;

/** The inputs that `contract` names. The caller types and gives them. */
export type LinkInputs = { extraction: unknown; text: string };

export const linking = defineCodeStep<LinkInputs, LinkingOutput>({
  id: "saisie/02-relier",
  contract,
  schema: linkingSchema,
});
