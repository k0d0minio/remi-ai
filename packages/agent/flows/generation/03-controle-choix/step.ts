/**
 * The step `generation/03-controle-choix`: the code checks the choice of the
 * model — REM-198, D-16. The contract is `CONTEXT.md`. This file has the shape
 * of the output. The function is in `@remi/services`
 * (`server/remi/recipes/choice.ts`).
 *
 * Pure: no I/O and no clock.
 */

import { z } from "zod";

import { defineCodeStep } from "../../../src/step";
import contract from "./CONTEXT.md";

/** The ids of the checks of the contract, in its order. */
export const choiceCheckIds = [
  "codes-allowed",
  "slots-known",
  "required-slots-filled",
  "profile-permitted",
] as const;

export type ChoiceCheckId = (typeof choiceCheckIds)[number];

export const choiceRefusalCodes = [
  "code-not-an-option",
  "unknown-slot",
  "required-slot-empty",
  "profile-not-permitted",
] as const;

export const choiceCheckSchema = z.object({
  status: z.enum(["accepted", "refused"]),
  reasons: z.array(
    z.object({
      check: z.enum(choiceCheckIds),
      code: z.enum(choiceRefusalCodes),
      slot: z.string().nullable(),
    }),
  ),
});

export type ChoiceCheck = z.infer<typeof choiceCheckSchema>;

/** The inputs that `contract` names. The caller types and gives them. */
export type ChoiceCheckInputs = {
  reply: unknown;
  slots: unknown;
  profiles: unknown;
};

export const choiceCheckStep = defineCodeStep<ChoiceCheckInputs, ChoiceCheck>({
  id: "generation/03-controle-choix",
  contract,
  schema: choiceCheckSchema,
});
