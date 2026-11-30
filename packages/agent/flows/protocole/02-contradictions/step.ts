/**
 * The step `protocole/02-contradictions`: the contradictions of the protocol —
 * REM-212, section 6 of the design. The contract is `CONTEXT.md`. This file
 * has the vocabulary and the shape of the list. The detection is in
 * `@remi/services` (`server/remi/protocol/contradictions.ts`).
 *
 * Pure: no I/O and no clock.
 */

import { z } from "zod";

import { defineCodeStep } from "../../../src/step";
import { REDACTED_TEXT, type ResolvedProtocol } from "../01-resoudre/step";
import contract from "./CONTEXT.md";

/** The eight contradictions of the section 6. Each one is a check of the contract. */
export const contradictionIds = [
  "protein-vs-split",
  "split-incoherent",
  "orientation-vs-diet",
  "favour-and-eviction",
  "preference-vs-allergy",
  "targets-infeasible",
  "calorie-target-missing",
  "risk-profile-without-review",
] as const;

export type ContradictionId = (typeof contradictionIds)[number];

/** What a blocking contradiction stops. */
export const contradictionBlocks = ["activation", "generation"] as const;

export type ContradictionBlock = (typeof contradictionBlocks)[number];

export const contradictionSchema = z.object({
  id: z.enum(contradictionIds),
  /** `blocking` stops what `blocks` names. `flagged` is shown and stops nothing. */
  severity: z.enum(["blocking", "flagged"]),
  blocks: z.array(z.enum(contradictionBlocks)),
  /** The terms or the meals that it concerns. */
  subjects: z.array(
    z.object({
      label: z.string(),
      /** True when the label is a text of the patient. */
      freeText: z.boolean(),
    }),
  ),
});

export type Contradiction = z.infer<typeof contradictionSchema>;

export const contradictionsSchema = z.object({
  contradictions: z.array(contradictionSchema),
});

export type ContradictionList = z.infer<typeof contradictionsSchema>;

export type ContradictionInputs = { protocol: ResolvedProtocol };

export const contradictionsStep = defineCodeStep<
  ContradictionInputs,
  ContradictionList
>({
  id: "protocole/02-contradictions",
  contract,
  schema: contradictionsSchema,
});

/** The list as the journal keeps it: no text of the patient. */
export const redactContradictions = (
  list: readonly Contradiction[],
): Contradiction[] =>
  list.map((entry) => ({
    ...entry,
    subjects: entry.subjects.map((subject) =>
      subject.freeText ? { ...subject, label: REDACTED_TEXT } : subject,
    ),
  }));
