/**
 * The step `generation/05-controle`: one function checks the generated recipes
 * of a day and gives the list of the reasons — REM-195, design
 * `moteur-nutritionnel.md` §7. The contract is `CONTEXT.md`. This file has the
 * shape of the output. The function is in `@remi/services`
 * (`server/remi/recipes/`): it reads the compatibility gate, which this
 * package does not know.
 *
 * Pure: no I/O and no clock.
 */

import { z } from "zod";

import { defineCodeStep } from "../../../src/step";
import contract from "./CONTEXT.md";

/** The checks of the contract, in the order of the run. The gate is last. */
export const recipeCheckIds = [
  "ingredients-allowed",
  "text-names-listed-foods",
  "text-numbers-match",
  "ingredients-used",
  "quantities-in-ranges",
  "day-targets",
  "cooking-steps-complete",
  "food-safety",
  "level-fits",
  "equipment-fits",
  "no-diet-words",
  "gate-passes",
] as const;

export type RecipeCheckId = (typeof recipeCheckIds)[number];

/** The code of each reason. A closed list: a reason never holds a text. */
export const recipeRefusalCodes = [
  // ingredients-allowed
  "no-allowed-list",
  "no-food-code",
  "not-allowed",
  // text-names-listed-foods
  "food-not-listed",
  // text-numbers-match
  "number-mismatch",
  // ingredients-used
  "ingredient-unused",
  // quantities-in-ranges
  "no-skeleton",
  "slots-mismatch",
  "unknown-slot",
  "required-slot-missing",
  "grams-missing",
  "grams-out-of-range",
  "ratio-out-of-range",
  // day-targets
  "no-recipe",
  "no-energy-target",
  "no-protein-target",
  "coverage-too-low",
  "protein-below-target",
  "energy-out-of-tolerance",
  // cooking-steps-complete
  "duration-missing",
  "oven-temperature-missing",
  // food-safety
  "core-temperature-missing",
  "core-temperature-low",
  "rice-reheated-twice",
  "pregnancy-exclusion",
  // level-fits
  "level-missing",
  "level-too-high",
  "technique-missing",
  "technique-unknown",
  "technique-too-hard",
  // equipment-fits
  "equipment-missing",
  // no-diet-words
  "diet-word",
  // gate-passes
  "gate-incompatible",
  "gate-uncertain",
] as const;

export type RecipeRefusalCode = (typeof recipeRefusalCodes)[number];

/** Where a reason is. `index` is the place in the list, or null. */
export const recipeReasonPlaces = [
  "title",
  "description",
  "ingredient",
  "step",
  "recipe",
  "day",
] as const;

const reason = z.object({
  check: z.enum(recipeCheckIds),
  code: z.enum(recipeRefusalCodes),
  place: z.enum(recipeReasonPlaces),
  index: z.number().int().min(0).nullable(),
});

export type RecipeRefusal = z.infer<typeof reason>;

const verdict = z.object({
  status: z.enum(["accepted", "refused"]),
  reasons: z.array(reason),
});

export const recipeCheckSchema = z.object({
  date: z.string(),
  status: z.enum(["accepted", "refused"]),
  recipes: z.array(verdict),
  day: verdict,
});

export type RecipeCheck = z.infer<typeof recipeCheckSchema>;

/** The inputs that `contract` names. The caller (`@remi/services`) types them. */
export type RecipeCheckInputs = {
  date: string;
  protocol: unknown;
  safety: unknown;
  allowed: unknown;
  foods: unknown;
  values: unknown;
  recipes: unknown;
};

export const recipeCheckStep = defineCodeStep<RecipeCheckInputs, RecipeCheck>({
  id: "generation/05-controle",
  contract,
  schema: recipeCheckSchema,
});
