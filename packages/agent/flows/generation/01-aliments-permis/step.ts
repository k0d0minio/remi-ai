/**
 * The step `generation/01-aliments-permis`: the foods that REMI can use for
 * one patient on one day — REM-196. The contract is `CONTEXT.md`. This file
 * has the shape of the output. The function is in `@remi/services`
 * (`server/remi/foods/`): it reads the compatibility gate, which this package
 * does not know.
 *
 * Pure: no I/O and no clock.
 */

import { z } from "zod";

import { defineCodeStep } from "../../../src/step";
import contract from "./CONTEXT.md";

/** The sources of a reason of the gate, as `CompatibilitySource`. */
const reasonSources = [
  "allergy",
  "intolerance",
  "coeliac",
  "diet",
  "eviction",
] as const;

const marks = z.object({
  /** The term of the protocol « à favoriser » that names this food, or null. */
  favour: z.string().nullable(),
  /** The term of the protocol « à limiter » and its level, or null. */
  limit: z
    .object({
      term: z.string(),
      level: z.enum(["reduce", "rare"]).nullable(),
    })
    .nullable(),
  /** In season for the month of the day, in Belgium. */
  season: z.boolean(),
  /** The Belgian food guidelines, only where the protocol marks nothing. */
  guideline: z
    .object({ kind: z.enum(["favour", "limit"]), label: z.string() })
    .nullable(),
});

const food = z.object({
  /** CIQUAL's `alim_code`. */
  code: z.string(),
  /** The CIQUAL name. */
  name: z.string(),
});

export const allowedFoodsSchema = z.object({
  date: z.string(),
  status: z.enum(["listed", "no-list"]),
  blockers: z.array(
    z.object({
      kind: z.enum(["unresolved_exclusion", "missing_patient_data"]),
      subject: z.string(),
    }),
  ),
  allowed: z.array(food.extend({ marks })),
  removed: z.array(
    food.extend({
      reasons: z.array(
        z.object({
          source: z.enum(reasonSources),
          rule: z.string(),
          pastEnd: z.boolean(),
        }),
      ),
      /** The doubts of the gate: a trace, a cross-contamination. */
      unknowns: z.array(
        z.object({ kind: z.string(), rule: z.string().nullable() }),
      ),
    }),
  ),
});

export type AllowedFoods = z.infer<typeof allowedFoodsSchema>;

/** The inputs that `contract` names. The caller (`@remi/services`) types them. */
export type AllowedFoodsInputs = {
  protocol: unknown;
  safety: unknown;
  foods: unknown;
  date: string;
};

export const allowedFoodsStep = defineCodeStep<AllowedFoodsInputs, AllowedFoods>(
  {
    id: "generation/01-aliments-permis",
    contract,
    schema: allowedFoodsSchema,
  },
);

/**
 * The list as a journal row keeps it: the counts, never a food name with a
 * reason. A reason can hold the « Autre » text of an allergy.
 */
export const summariseAllowedFoods = (list: AllowedFoods) => ({
  date: list.date,
  status: list.status,
  blockers: list.blockers.length,
  allowed: list.allowed.length,
  removed: list.removed.length,
});
