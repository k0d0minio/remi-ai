/**
 * The step `generation/04-rediger`: the model writes the title and the text of
 * the steps of an assembled recipe — REM-198. The contract is `CONTEXT.md`,
 * and the system text is `prompt.md`. This file has the shape of the reply and
 * the user text.
 *
 * Pure: no I/O and no clock. The caller (`server/remi/recipes/generate.ts` of
 * `@remi/services`) puts the texts in the assembled recipe, and the check of a
 * generated recipe (`generation/05-controle`) reads the result.
 *
 * **The schema of a call is built from its inputs.** `recipeWritingSchemaFor`
 * gives one key for each assembled step (`e1` to `eN`), so the reply has
 * exactly one text for each step. A list with a length would do the same, and
 * a provider can refuse a length constraint in a structured output.
 *
 * **Pseudonymous by type.** `RecipeWritingInputs` has no field for a name, an
 * e-mail address, a birth date or a database id.
 */

import { z } from "zod";

import { defineStep } from "../../../src/step";
import contract from "./CONTEXT.md";
import system from "./prompt.md";

export type RecipeWritingInputs = {
  dish: {
    title: string;
    /** The meal in French: « déjeuner ». */
    meal: string;
  };
  /** The title of the chosen flavour profile. */
  profile: string;
  /** The name of each ingredient, from the food record. */
  ingredients: readonly string[];
  /** Each assembled step: its text and the label of its technique. */
  steps: readonly { text: string; technique: string }[];
  level: 1 | 2 | 3;
  /** The codes of the refusal of the first attempt. Empty otherwise. */
  refusal: readonly string[];
};

const recipeWritingSchema = z.object({
  title: z.string().describe("the title of the recipe, in French"),
  steps: z
    .record(z.string(), z.string())
    .describe("the text of each step, by key: e1, e2 and so on"),
});

export type RecipeWritingReply = z.infer<typeof recipeWritingSchema>;

/** The key of the step at `index` in the reply: `e1` for the first. */
export const writingStepKey = (index: number) => `e${index + 1}`;

/** The schema of one call: one required text for each assembled step. */
export const recipeWritingSchemaFor = (
  inputs: Pick<RecipeWritingInputs, "steps">,
): z.ZodType<RecipeWritingReply> =>
  z.object({
    title: z.string().describe("the title of the recipe, in French"),
    steps: z.object(
      Object.fromEntries(
        inputs.steps.map((_, index) => [
          writingStepKey(index),
          z.string().describe(`the text of step ${index + 1}`),
        ]),
      ),
    ),
  }) as unknown as z.ZodType<RecipeWritingReply>;

const LEVELS = {
  1: "1 — je débute",
  2: "2 — je me débrouille",
  3: "3 — je cuisine avec plaisir",
} as const;

/** A text of the data, as one line with no angle bracket. */
const inline = (value: string) =>
  value.replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();

const render = (inputs: RecipeWritingInputs): string => {
  const refusal =
    inputs.refusal.length === 0
      ? []
      : [
          `Premier essai refusé, codes du refus : ${inputs.refusal.map(inline).join(", ")}. Corrige ce qui a causé le refus.`,
        ];
  return [
    `Plat : ${inline(inputs.dish.title)}`,
    `Repas : ${inline(inputs.dish.meal)}`,
    `Profil de saveur : ${inline(inputs.profile)}`,
    `Niveau en cuisine : ${LEVELS[inputs.level]}`,
    [
      "Ingrédients (les seuls aliments que tu peux nommer)",
      ...inputs.ingredients.map((name) => `- ${inline(name)}`),
    ].join("\n"),
    [
      "Étapes à réécrire, en tutoyant la personne",
      ...inputs.steps.map(
        (step, index) =>
          `- ${writingStepKey(index)} (${inline(step.technique)}) : ${inline(step.text)}`,
      ),
    ].join("\n"),
    ...refusal,
    `Réponds avec « title » et « steps » : une clé par étape, de ${writingStepKey(0)} à ${writingStepKey(inputs.steps.length - 1)}.`,
  ].join("\n\n");
};

export const recipeWriting = defineStep({
  id: "generation/04-rediger",
  contract,
  prompt: system,
  schema: recipeWritingSchema,
  render,
});
