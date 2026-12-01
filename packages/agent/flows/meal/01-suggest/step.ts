/**
 * The step `meal/01-suggest`: REMI's answer to a planned meal — REM-102,
 * story 28, D-16 and D-30. The contract is `CONTEXT.md`, and the system text
 * is `prompt.md`. This file has the shape of the reply and the user text.
 *
 * Pure: no I/O and no clock. The caller (`server/meals/suggest.ts` of
 * `@remi/services`) loads the data, and checks the reply in code after the
 * generation.
 *
 * **Pseudonymous by type.** `MealPromptContext` has no field for a name, an
 * e-mail address, a birth date or an id. Each validated item gets a short
 * reference (`R1`, `L1`, `O1`) in place of its database id. The model names the
 * reference of the item that its improvement serves, and the caller reads the
 * item's own words from `basis`.
 *
 * The context is the resolved protocol (REM-212), written in the five levels
 * of D-30 and the transversal items. The order decides on a conflict, and the
 * system text tells the model so. This file decides nothing nutritional about
 * a parameter: what the suggestion does with each one is REM-213.
 *
 * Morgane has not tuned this text. Her v1 prompt (« Prompt.docx », 24 October
 * 2026) is the reference for the tone and the two blocks.
 */

import { z } from "zod";

import { defineStep } from "../../../src/step";
import type { ResolvedProtocol } from "../../protocole/01-resoudre/step";
import contract from "./CONTEXT.md";
import system from "./prompt.md";

/**
 * The same three kinds as `mealImprovementKinds` of `@remi/services/shared`.
 * This package imports no other package of the repo, thus the list is written
 * here too. `server/meals/suggest.ts` gives one to the other in both
 * directions, so the typecheck fails when the two lists differ.
 */
const improvementKinds = ["add", "replace", "remove"] as const;

/** The improvement that the person refused (REM-103). */
type RefusedImprovement = {
  kind: (typeof improvementKinds)[number];
  food: string;
  replaces: string | null;
};

export type MealPromptContext = {
  /** The planned meal, as the patient typed it. */
  meal: string;
  /**
   * The whole resolved protocol of the patient for the day (REM-212): the five
   * levels and the transversal items. With no validated version it has level 1
   * and the declared diet only: the prompt then has safety data only.
   */
  protocol: ResolvedProtocol;
  /**
   * The improvement that the person refused (REM-103). The prompt then asks
   * for a different one. The caller checks the reply in code.
   */
  refused?: RefusedImprovement | null;
};

/**
 * The reply. No length and no count is in the schema: a provider can refuse
 * such a constraint in a structured output. The caller checks them in code.
 * Each field is required, and « none » is `null` or an empty list.
 */
const mealSuggestionSchema = z.object({
  understood: z
    .boolean()
    .describe("false when the text is not a meal or is too vague"),
  excludedFound: z
    .array(z.string())
    .describe(
      "each food of the meal that holds, or can hold, an exclusion of the patient",
    ),
  goodPoints: z
    .array(z.string())
    .describe("one to three short sentences in French"),
  improvement: z
    .object({
      kind: z.enum(improvementKinds),
      food: z
        .string()
        .describe(
          "one simple food, one to three words, no quantity: the food to add, the replacement, or the food to remove",
        ),
      replaces: z
        .string()
        .nullable()
        .describe("for replace: the food of the meal that is replaced"),
      explanation: z
        .string()
        .describe(
          "one short sentence in French: the reason only, without the action and without the name of the proposed food",
        ),
      basis: z
        .string()
        .describe("the reference in brackets of the item that it serves"),
    })
    .nullable(),
});

export type MealSuggestionReply = z.infer<typeof mealSuggestionSchema>;

const NOT_ENTERED = "Non renseigné";

/** The words of the meals and of the orientations (Morgane's tables, stories 11 and 12). */
const SLOT_LABELS = {
  breakfast: "petit-déjeuner",
  lunch: "déjeuner",
  snack: "collation",
  dinner: "dîner",
} as const;

const ORIENTATION_LABELS = {
  protein_fat: "Protéiné et lipidique",
  complete_balanced: "Complet et équilibré",
  light_plant: "Léger à dominante végétale",
  carb_leaning: "Plutôt glucidique",
  free: "Libre / selon les besoins",
} as const;

const FASTING_LABELS = {
  none: "Aucun jeûne intermittent",
  skip_breakfast: "Suppression du petit-déjeuner",
  skip_dinner: "Suppression du dîner",
} as const;

const LIMIT_LEVEL_LABELS = { reduce: "à réduire", rare: "rarement" } as const;

const UNKNOWN_TERM = "terme non reconnu par REMI";

/** A text of the model or of the patient, as one line with no angle bracket. */
const inline = (value: string | null | undefined) =>
  (value ?? "").replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();

const refusedText = (refused: RefusedImprovement) => {
  const food = inline(refused.food);
  switch (refused.kind) {
    case "add":
      return `ajouter « ${food} »`;
    case "remove":
      return `retirer « ${food} »`;
    case "replace":
      return `remplacer « ${inline(refused.replaces)} » par « ${food} »`;
  }
};

const filled = (value: string | null | undefined) => (value ?? "").trim();

/** One validated item. `detail` is `""` when there is none. */
type Item = { title: string; detail: string };

const itemText = (item: Item) => {
  const title = filled(item.title);
  const detail = filled(item.detail);
  return detail === "" ? title : `${title} — ${detail}`;
};

const numberText = (value: number) => String(Math.round(value));

/** The user text, and the references that it gives to the validated items. */
const build = (context: MealPromptContext) => {
  const { protocol } = context;
  const validated = protocol.protocolVersion !== null;
  const basis = new Map<string, string>();
  const referenced = (prefix: string, items: readonly Item[]) =>
    items
      .filter((item) => filled(item.title) !== "")
      .map((item, index) => {
        const ref = `${prefix}${index + 1}`;
        basis.set(ref, filled(item.title));
        return `- [${ref}] ${itemText(item)}`;
      });
  const plain = (lines: readonly string[]) =>
    lines
      .map(filled)
      .filter((line) => line !== "")
      .map((line) => `- ${line}`);
  const section = (heading: string, lines: readonly string[]) =>
    lines.length === 0 ? null : `${heading}\n${lines.join("\n")}`;

  // Level 1. The resolver writes each label in French.
  const exclusions = plain(
    protocol.safety.exclusions.map((entry) => entry.label),
  );
  if (protocol.safety.unanswered) {
    exclusions.push(
      `- Allergies ou intolérances : ${NOT_ENTERED}. Ne présente aucun aliment comme sûr.`,
    );
  }
  const riskFlags = protocol.safety.riskProfile.flags
    .map(filled)
    .filter((flag) => flag !== "");
  if (riskFlags.length > 0) {
    exclusions.push(`- Profil à risque : ${riskFlags.join(", ")}`);
  }
  exclusions.push(
    ...plain(
      protocol.safety.contraindications.map(
        (entry) => `Contre-indication : ${entry}`,
      ),
    ),
  );

  // Level 2. The diet is the patient's own declaration, validated or not.
  const diet = protocol.frame.diet;
  const dietLabel = filled(diet.label);
  const dietNote = filled(diet.note);
  const dietText =
    dietLabel === ""
      ? NOT_ENTERED
      : dietNote === ""
        ? dietLabel
        : `${dietLabel} — ${dietNote}`;

  const instruction = filled(protocol.frame.instruction);
  const limits: Item[] = protocol.frame.limits.map((limit) => ({
    title: limit.term,
    detail: [
      limit.level === null ? "" : LIMIT_LEVEL_LABELS[limit.level],
      limit.status === "unknown" ? UNKNOWN_TERM : "",
    ]
      .filter((part) => part !== "")
      .join(" — "),
  }));
  const mealsOn = protocol.frame.meals
    .filter((meal) => meal.state === "on")
    .map((meal) => SLOT_LABELS[meal.slot]);
  const mealsOff = protocol.frame.meals
    .filter(
      (meal) => meal.state === "off" || meal.state === "removed_by_fasting",
    )
    .map((meal) => SLOT_LABELS[meal.slot]);
  const frameMeals = [
    ...(mealsOn.length === 0 ? [] : [`Repas pris : ${mealsOn.join(", ")}`]),
    ...(mealsOff.length === 0
      ? []
      : [`Repas non pris : ${mealsOff.join(", ")}`]),
    ...(protocol.frame.fasting === null
      ? []
      : [`Jeûne : ${FASTING_LABELS[protocol.frame.fasting]}`]),
  ];

  // Level 3. A value that is not validated is null, and it has no line.
  const { energyKcal, proteinGrams } = protocol.parameters;
  const parameters: Item[] = [
    ...(proteinGrams === null
      ? []
      : [
          {
            title: `Besoins protéiques : ${numberText(proteinGrams)} g par jour`,
            detail: "",
          },
        ]),
    ...(energyKcal === null
      ? []
      : [
          {
            title: `Besoins énergétiques : ${numberText(energyKcal)} kcal par jour`,
            detail: "",
          },
        ]),
  ];
  const split = protocol.parameters.breakdown;
  const splitParts = split
    ? [
        split.carbohydratePct === null
          ? null
          : `glucides ${numberText(split.carbohydratePct)} %`,
        split.fatPct === null ? null : `lipides ${numberText(split.fatPct)} %`,
        split.proteinPct === null
          ? null
          : `protéines ${numberText(split.proteinPct)} %`,
      ].filter((part): part is string => part !== null)
    : [];
  const parameterLines = plain([
    ...(splitParts.length === 0
      ? []
      : [`Répartition des macronutriments validée : ${splitParts.join(", ")}`]),
    ...(split?.orientation
      ? [`Orientation validée de la répartition : ${split.orientation}`]
      : []),
    ...protocol.parameters.mealOrientations.map(
      (entry) =>
        `Orientation du ${SLOT_LABELS[entry.slot]} : ${ORIENTATION_LABELS[entry.orientation]}`,
    ),
  ]);

  // Level 4. The first goal is the main goal.
  const mainGoal = protocol.optimisation.mainGoal;
  const favours: Item[] = protocol.optimisation.favours.map((favour) => ({
    title: favour.term,
    detail: favour.status === "unknown" ? UNKNOWN_TERM : "",
  }));

  // Level 5.
  const { preferences } = protocol;
  const preferenceLines = plain([
    ...(preferences.cookingLevel === null
      ? []
      : [`Niveau en cuisine : ${preferences.cookingLevel}`]),
    ...(preferences.equipment.length === 0
      ? []
      : [`Équipement : ${preferences.equipment.join(", ")}`]),
    ...(preferences.cuisines.length === 0
      ? []
      : [`Cuisines préférées : ${preferences.cuisines.join(", ")}`]),
    ...(preferences.tastes.length === 0
      ? []
      : [`Goûts : ${preferences.tastes.map(inline).join(", ")}`]),
  ]);

  // The transversal items.
  const transversalLines = plain([
    ...protocol.transversal.supplements.map((supplement) =>
      [
        `Complément : ${supplement.name}`,
        supplement.dose,
        supplement.timing,
        supplement.reason,
      ]
        .map(filled)
        .filter((part) => part !== "")
        .join(" — "),
    ),
    ...protocol.transversal.lifestyleAdvice.map(
      (advice) => `Conseil de vie : ${itemText(advice)}`,
    ),
  ]);

  const sections = [
    section(
      "Niveau 1 — Sécurité : allergies, intolérances et évictions totales (exclusions)",
      exclusions.length === 0 ? ["- Aucune exclusion déclarée."] : exclusions,
    ),
    section("Niveau 2 — Alimentation déclarée par la personne", [
      `- ${dietText}`,
    ]),
    validated
      ? section("Niveau 2 — Cadre validé par le praticien", [
          ...(instruction === "" ? [] : [`- Consigne : ${instruction}`]),
          ...referenced("R", protocol.frame.recommendations),
          ...plain(frameMeals),
        ])
      : "Aucune recommandation n'est validée par le praticien. « improvement » est null. Ne dis rien qui ressemble à une recommandation.",
    validated
      ? section("Niveau 2 — Aliments à limiter", referenced("L", limits))
      : null,
    validated
      ? section("Niveau 3 — Paramètres validés", [
          ...referenced("P", parameters),
          ...parameterLines,
        ])
      : null,
    validated && mainGoal
      ? section(
          "Niveau 4 — Optimisation : objectif principal",
          referenced("O", [{ title: mainGoal.title, detail: mainGoal.detail }]),
        )
      : null,
    validated
      ? section(
          "Niveau 4 — Optimisation : objectifs secondaires",
          referenced("S", protocol.optimisation.secondaryGoals),
        )
      : null,
    validated
      ? section(
          "Niveau 4 — Optimisation : aliments à favoriser",
          referenced("F", favours),
        )
      : null,
    validated
      ? section("Niveau 5 — Préférences de la personne", preferenceLines)
      : null,
    validated
      ? section(
          "Éléments transversaux : compléments et conseils de vie",
          transversalLines,
        )
      : null,
  ].filter((part): part is string => part !== null);

  const refused = context.refused
    ? [
        [
          "Suggestion déjà refusée",
          `- La personne a répondu « Pas pour moi » à cette suggestion : ${refusedText(context.refused)}.`,
          "- Propose une amélioration différente, avec un autre aliment. Ne propose pas de nouveau cet aliment, ni une variante de cet aliment.",
          "- S'il n'y a pas d'autre amélioration utile, « improvement » est null.",
        ].join("\n"),
      ]
    : [];

  const prompt = [
    "Contexte",
    ...sections,
    ...refused,
    "Repas prévu",
    // The patient's text cannot close the block: it has no angle bracket.
    `<repas>\n${context.meal.replace(/[<>]/g, " ").trim()}\n</repas>`,
  ].join("\n\n");

  return { prompt, basis };
};

/**
 * The validated items that an improvement can serve: the reference, and the
 * item's title as the practitioner wrote it. Empty when no version is
 * validated: no improvement is then possible. The references are the ones of
 * the user text for the same inputs.
 */
export const mealSuggestionBasis = (
  context: MealPromptContext,
): ReadonlyMap<string, string> => build(context).basis;

export const mealSuggestion = defineStep({
  id: "meal/01-suggest",
  contract,
  prompt: system,
  schema: mealSuggestionSchema,
  render: (context: MealPromptContext) => build(context).prompt,
});
