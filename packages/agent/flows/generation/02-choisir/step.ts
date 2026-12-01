/**
 * The step `generation/02-choisir`: the model chooses the foods of a dish and
 * its flavour profile — REM-198. The contract is `CONTEXT.md`, and the system
 * text is `prompt.md`. This file has the shape of the reply and the user text.
 *
 * Pure: no I/O and no clock. The caller (`server/remi/recipes/generate.ts` of
 * `@remi/services`) loads the data, and checks the reply in code after the
 * generation (`generation/03-controle-choix`).
 *
 * **The schema of a call is built from its inputs.** `recipeChoiceSchemaFor`
 * gives each slot an enumeration of the codes of its options, so the model
 * can give no other code (research report, 7.4). The exported step has the
 * general shape, for the contract and the journal. The caller runs the step
 * with the schema of the call.
 *
 * **Pseudonymous by type.** `RecipeChoiceInputs` has no field for a name, an
 * e-mail address, a birth date or a database id.
 */

import { z } from "zod";

import { defineStep } from "../../../src/step";
import type { AllowedFoods } from "../01-aliments-permis/step";
import contract from "./CONTEXT.md";
import system from "./prompt.md";

/** One allowed food: the CIQUAL code, the CIQUAL name and the marks. */
export type RecipeChoiceOption = AllowedFoods["allowed"][number];

export type RecipeChoiceSlot = {
  /** The key of the slot in the skeleton: `legumes`. */
  key: string;
  /** The label of the slot: « Légumes ». */
  label: string;
  required: boolean;
  /** The allowed foods of the role of the slot. */
  options: readonly RecipeChoiceOption[];
};

export type RecipeChoiceProfile = {
  key: string;
  title: string;
  description: string;
};

export type RecipeChoiceInputs = {
  dish: {
    title: string;
    description: string;
    /** The meal in French: « déjeuner ». */
    meal: string;
  };
  slots: readonly RecipeChoiceSlot[];
  profiles: readonly RecipeChoiceProfile[];
  /** The codes of the refusal of the first attempt. Empty otherwise. */
  refusal: readonly string[];
};

/**
 * The general shape of the reply: the journal and the contract read it. A
 * call uses `recipeChoiceSchemaFor`, which has the same fields.
 */
const recipeChoiceSchema = z.object({
  foods: z
    .record(z.string(), z.string().nullable())
    .describe("for each slot, the CIQUAL code of the chosen food, or null"),
  profile: z.string().describe("the key of the chosen flavour profile"),
});

export type RecipeChoiceReply = z.infer<typeof recipeChoiceSchema>;

const enumOf = (values: readonly string[]) => {
  const [first, ...rest] = [...new Set(values)];
  return first === undefined ? null : z.enum([first, ...rest]);
};

/**
 * The schema of one call. Each slot is a key. Its value is one code of its
 * options, or null for an optional slot. A required slot with no option, or
 * a skeleton with no profile, has no schema: the caller does not call.
 */
export const recipeChoiceSchemaFor = (
  inputs: Pick<RecipeChoiceInputs, "slots" | "profiles">,
): z.ZodType<RecipeChoiceReply> | null => {
  const profile = enumOf(inputs.profiles.map((entry) => entry.key));
  if (profile === null) {
    return null;
  }
  const shape: Record<string, z.ZodType<string | null>> = {};
  for (const slot of inputs.slots) {
    const codes = enumOf(slot.options.map((option) => option.code));
    if (codes === null) {
      if (slot.required) {
        return null;
      }
      shape[slot.key] = z.null();
      continue;
    }
    shape[slot.key] = slot.required ? codes : codes.nullable();
  }
  return z.object({
    foods: z.object(shape),
    profile,
  }) as unknown as z.ZodType<RecipeChoiceReply>;
};

const LIMIT_LEVELS = { reduce: "à réduire", rare: "rarement" } as const;

/** The marks of a food, in French, for the user text. */
export const optionMarks = (option: RecipeChoiceOption): string[] => {
  const { marks } = option;
  return [
    ...(marks.favour === null ? [] : ["à favoriser"]),
    ...(marks.limit === null
      ? []
      : [
          marks.limit.level === null
            ? "à limiter"
            : `à limiter (${LIMIT_LEVELS[marks.limit.level]})`,
        ]),
    ...(marks.season ? ["de saison"] : []),
    ...(marks.guideline === null
      ? []
      : [
          marks.guideline.kind === "favour"
            ? "repère belge : à favoriser"
            : "repère belge : à limiter",
        ]),
  ];
};

/** A text of the data, as one line with no angle bracket. */
const inline = (value: string) =>
  value.replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();

const render = (inputs: RecipeChoiceInputs): string => {
  const slots = inputs.slots.map((slot) => {
    const head = `Emplacement « ${slot.key} » — ${inline(slot.label)} (${slot.required ? "obligatoire" : "facultatif"})`;
    const options =
      slot.options.length === 0
        ? ["- aucune option : null"]
        : slot.options.map((option) => {
            const marks = optionMarks(option);
            return `- ${option.code} : ${inline(option.name)}${marks.length === 0 ? "" : ` (${marks.join(", ")})`}`;
          });
    return [head, ...options].join("\n");
  });
  const profiles = inputs.profiles.map(
    (profile) =>
      `- ${profile.key} : ${inline(profile.title)} — ${inline(profile.description)}`,
  );
  const refusal =
    inputs.refusal.length === 0
      ? []
      : [
          `Premier essai refusé, codes du refus : ${inputs.refusal.map(inline).join(", ")}. Fais un autre choix.`,
        ];
  return [
    `Plat : ${inline(inputs.dish.title)} — ${inline(inputs.dish.description)}`,
    `Repas : ${inline(inputs.dish.meal)}`,
    "Emplacements et options (code : aliment)",
    ...slots,
    "Profils de saveur (clé : profil)",
    profiles.join("\n"),
    ...refusal,
    "Réponds avec « foods » (un code par emplacement) et « profile » (une clé).",
  ].join("\n\n");
};

export const recipeChoice = defineStep({
  id: "generation/02-choisir",
  contract,
  prompt: system,
  schema: recipeChoiceSchema,
  render,
});
