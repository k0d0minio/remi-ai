/**
 * The step `protocole/01-resoudre`: the resolved protocol — REM-212, D-30. The
 * contract is `CONTEXT.md`. This file has the shape of the value and its
 * journal view. The function that builds the value is in `@remi/services`
 * (`server/remi/protocol/`): it reads the database, and this package does not.
 *
 * Pure: no I/O and no clock.
 *
 * The five levels are the order of D-30. A stronger level wins on a conflict.
 * Level 1 is safety and level 5 is the preferences of the patient.
 *
 * The lists below (slots, orientations, fasting options, the two limit levels)
 * are the same lists as in `@remi/services/shared`. This package imports no
 * other package of the repo, thus they are written here too. The builder gives
 * one to the other in both directions, so the typecheck fails when they differ.
 */

import { z } from "zod";

import { defineCodeStep } from "../../../src/step";
import contract from "./CONTEXT.md";

/** Raise it when the shape changes. The journal keeps the version it read. */
export const RESOLVED_PROTOCOL_SCHEMA_VERSION = 1;

const mealSlots = ["breakfast", "lunch", "snack", "dinner"] as const;

const mealOrientations = [
  "protein_fat",
  "complete_balanced",
  "light_plant",
  "carb_leaning",
  "free",
] as const;

const fastingOptions = ["none", "skip_breakfast", "skip_dinner"] as const;

/** A food term as the practitioner typed it, and what REMI made of it. */
const foodTerm = z.object({
  term: z.string(),
  /** `unknown`: REMI did not read the term. It is never read as safe (D-30). */
  status: z.enum(["resolved", "unknown"]),
});

const limitTerm = foodTerm.extend({
  level: z.enum(["reduce", "rare"]).nullable(),
});

const exclusion = z.object({
  kind: z.enum(["allergy", "intolerance", "coeliac", "eviction"]),
  /** In French, as the prompt writes it. */
  label: z.string(),
  /** True when the label holds a text that the patient wrote. */
  freeText: z.boolean(),
  /**
   * Where the exclusion comes from: `patient` (the declaration, live),
   * `validated` (a directive of the validated version) or `live` (a directive
   * of the working copy that is not validated yet: the stricter set wins,
   * decision of 2026-12-01 relayed by the coordinator).
   */
  source: z.enum(["patient", "validated", "live"]),
  /** An eviction only: `YYYY-MM-DD`, or null. */
  startsOn: z.string().nullable(),
  endsOn: z.string().nullable(),
  durable: z.boolean(),
});

const item = z.object({ title: z.string(), detail: z.string() });

const breakdown = z.object({
  mode: z.enum(["required", "practitioner", "none"]),
  carbohydratePct: z.number().nullable(),
  fatPct: z.number().nullable(),
  proteinPct: z.number().nullable(),
  orientation: z.string().nullable(),
});

export const resolvedProtocolSchema = z.object({
  schemaVersion: z.literal(RESOLVED_PROTOCOL_SCHEMA_VERSION),
  date: z.string(),
  /** Null: no version is validated. The value then has level 1 only. */
  protocolVersion: z
    .object({ number: z.number().int().positive(), validatedAt: z.string() })
    .nullable(),
  /** Level 1. */
  safety: z.object({
    exclusions: z.array(exclusion),
    /** The patient gave no answer on allergies or on intolerances. */
    unanswered: z.boolean(),
    riskProfile: z.object({
      /**
       * `grossesse`, `trouble-alimentaire`, `renal`, `75-ans-et-plus` (REM-239).
       * The list lives in `shared/risk-profile.ts` of `@remi/services`.
       */
      flags: z.array(z.string()),
      reviewChoice: z.enum(["full", "sample"]).nullable(),
    }),
    contraindications: z.array(z.string()),
  }),
  /** Level 2. */
  frame: z.object({
    diet: z.object({
      key: z.string().nullable(),
      label: z.string().nullable(),
      /** The note that the patient wrote behind the diet « Autre ». */
      note: z.string().nullable(),
    }),
    instruction: z.string().nullable(),
    recommendations: z.array(item),
    limits: z.array(limitTerm),
    meals: z.array(
      z.object({
        slot: z.enum(mealSlots),
        state: z.enum(["on", "off", "removed_by_fasting", "not_entered"]),
      }),
    ),
    fasting: z.enum(fastingOptions).nullable(),
  }),
  /** Level 3. A value that is not validated is null. */
  parameters: z.object({
    energyKcal: z.number().nullable(),
    proteinGrams: z.number().nullable(),
    /** Null when absent, or when it needs a decision that nobody took. */
    breakdown: breakdown.nullable(),
    mealOrientations: z.array(
      z.object({
        slot: z.enum(mealSlots),
        orientation: z.enum(mealOrientations),
      }),
    ),
  }),
  /** Level 4. */
  optimisation: z.object({
    mainGoal: item.nullable(),
    secondaryGoals: z.array(item),
    favours: z.array(foodTerm),
  }),
  /** Level 5. The settings and the tastes of the patient. */
  preferences: z.object({
    cookingLevel: z.string().nullable(),
    equipment: z.array(z.string()),
    cuisines: z.array(z.string()),
    /** The text of the patient. */
    tastes: z.array(z.string()),
    /** The text of the patient. A preference that an allergy contradicts. */
    ignored: z.array(
      z.object({
        text: z.string(),
        reason: z.literal("conflicts_with_allergy"),
      }),
    ),
  }),
  transversal: z.object({
    supplements: z.array(
      z.object({
        name: z.string(),
        dose: z.string(),
        timing: z.string(),
        reason: z.string(),
      }),
    ),
    lifestyleAdvice: z.array(
      z.object({ category: z.string(), title: z.string(), detail: z.string() }),
    ),
  }),
  /** A food term that a stronger term removed from its level. */
  overridden: z.array(
    z.object({
      term: z.string(),
      kind: z.enum(["favour", "limit"]),
      /**
       * `live-eviction`: an eviction of the working copy, not validated yet.
       * The contradictions read `eviction` only.
       */
      by: z.enum(["limit", "eviction", "live-eviction"]),
    }),
  ),
});

export type ResolvedProtocol = z.infer<typeof resolvedProtocolSchema>;

/** The inputs that `contract` names. The caller (`@remi/services`) types them. */
export type ResolveInputs = {
  version: unknown;
  safety: unknown;
  dietNote: string | null;
  safetyExtras: unknown;
  preferences: unknown;
  date: string;
};

export const resolveProtocolStep = defineCodeStep<
  ResolveInputs,
  ResolvedProtocol
>({
  id: "protocole/01-resoudre",
  contract,
  schema: resolvedProtocolSchema,
});

/** The text that stands for a text of the patient in the journal. */
export const REDACTED_TEXT = "[texte du patient]";

/**
 * The value as the journal keeps it (REM-212, Q3): the same value with each
 * text of the patient replaced. A journal row never holds the « Autre » text
 * of an allergy, the note of the diet, a taste or an ignored preference. The
 * counts and the structure stay, so the diagnostic view still shows what REMI
 * received. The other texts are the practitioner's.
 */
export const redactResolvedProtocol = (
  protocol: ResolvedProtocol,
): ResolvedProtocol => ({
  ...protocol,
  safety: {
    ...protocol.safety,
    exclusions: protocol.safety.exclusions.map((entry) =>
      entry.freeText ? { ...entry, label: REDACTED_TEXT } : entry,
    ),
  },
  frame: {
    ...protocol.frame,
    diet: {
      ...protocol.frame.diet,
      note: protocol.frame.diet.note === null ? null : REDACTED_TEXT,
    },
  },
  preferences: {
    ...protocol.preferences,
    tastes: protocol.preferences.tastes.map(() => REDACTED_TEXT),
    ignored: protocol.preferences.ignored.map((entry) => ({
      ...entry,
      text: REDACTED_TEXT,
    })),
  },
});
