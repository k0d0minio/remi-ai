/**
 * One function checks the generated recipes of a day and gives the list of
 * the reasons — REM-195, design `moteur-nutritionnel.md` §7. The contract is
 * `generation/02-controle` of `@remi/agent`.
 *
 * The function runs each check of the contract on each recipe, then the
 * energy and the protein on the day (Q1), then the compatibility gate, last
 * and as it is (D-16, D-30). A reason is a code, a place and an index: never a
 * text of the patient or of the model. An unknown is never safe: a missing
 * value, technique or target refuses.
 *
 * It reuses the rules that have a home: the gate (`ai/compatibility.ts`), the
 * food-safety constants (`shared/food-safety.ts`, REM-237), the skeletons and
 * the techniques (`shared/recipe-skeletons/`, REM-193) and the nutrient
 * calculation (`shared/recipe-nutrients.ts`, REM-191 and REM-235).
 *
 * Pure: no I/O and no clock.
 */

import type {
  AllowedFoods,
  RecipeCheck,
  RecipeCheckId,
  RecipeRefusal,
  RecipeRefusalCode,
  ResolvedProtocol,
} from "@remi/agent";
import { recipeCheckIds } from "@remi/agent";

import {
  checkCompatibility,
  parseFoodText,
  type GateFood,
  type PatientSafetyData,
} from "../../../ai/compatibility";
import type { RemiStageCheck } from "../../../db/models/remi-run";
import {
  coreTemperatureRules,
  minCoreTemperatureFor,
  PREGNANCY_FLAG,
  pregnancyExclusions,
  RAW_WORDS,
} from "../../../shared/food-safety";
import {
  computeRecipeNutrients,
  nutrientIngredientsOf,
  type CiqualValues,
} from "../../../shared/recipe-nutrients";
import { skeletonOf, techniques } from "../../../shared/recipe-skeletons";
import {
  recipeEquipment,
  recipeGateItem,
  type RecipeEquipment,
  type RecipeLevel,
  type StructuredRecipe,
} from "../../../shared/structured-recipe";
import { termNamesIngredient } from "../foods/allowed";

/* ───────────────────────── input ───────────────────────── */

/** One generated recipe, as the assembly and the writing give it. */
export type GeneratedRecipe = {
  /** The title that the model wrote. */
  title: string;
  recipe: StructuredRecipe;
  /**
   * The key of the skeleton slot of each ingredient, in the order of
   * `recipe.ingredients`. Null for an ingredient that fills no slot: a spice
   * of the flavour profile.
   */
  slots: readonly (string | null)[];
};

export type RecipeCheckInput = {
  /** `YYYY-MM-DD` at the practice. */
  date: string;
  protocol: ResolvedProtocol;
  /** Level 1 and the diet, as the gate reads them (`gateSafetyOf`). */
  safety: PatientSafetyData;
  /** The output of `generation/01-aliments-permis` for the same day. */
  allowed: AllowedFoods;
  /** The food record of each CIQUAL code of the recipes. */
  foods: ReadonlyMap<string, GateFood>;
  /** The CIQUAL values of each food of the recipes, for 100 g. */
  values: CiqualValues;
  recipes: readonly GeneratedRecipe[];
};

export const RECIPE_CHECKS = recipeCheckIds;

/* ───────────────────────── constants ───────────────────────── */

/** The energy of the day is within this share of the validated target. */
export const ENERGY_TOLERANCE = 0.1;

/** The cooking level of a patient who gave none (Q2). */
export const DEFAULT_COOKING_LEVEL: RecipeLevel = 1;

/** The equipment of a patient who gave none: the hob only (Q2). */
export const DEFAULT_EQUIPMENT: readonly RecipeEquipment[] = ["hob"];

/** The equipment that heats. A step with one of them is a cooking step. */
const HEATING: ReadonlySet<RecipeEquipment> = new Set([
  "hob",
  "oven",
  "microwave",
  "steamer",
]);

const ED_FLAG = "trouble-alimentaire";

/**
 * The diet words that a recipe for a patient with a history of an eating
 * disorder never holds (Jamie, 2026-12-01, Q3: a fixed list, that Morgane
 * reviews later). Each pattern reads a text in lower case with no accents.
 */
export const DIET_WORD_PATTERNS: readonly RegExp[] = [
  /\bperte de poids\b/,
  /\bmaigri[a-z]*/,
  /\bminci[a-z]*/,
  /\bminceur\b/,
  /\bregimes?\b/,
  /\bcalori[a-z]*/,
  /\bdeficits?\b/,
  /\bleg(?:er|ers|ere|eres)\b/,
  /\balleg(?:e|ee|es|ees|er)\b/,
  /\bbruler\b/,
  /\bculpabili[a-z]*/,
  /\bkilos?\b/,
];

/** The words that say that a food is cooked already: « Jambon cuit ». */
const COOKED_WORDS = /\bcuit(?:e|s|es)?\b/;

/**
 * The raw words of `RAW_WORDS`, without « cru ». A CIQUAL name says « cru »
 * of each food that a recipe cooks (« Saumon, cru, élevage »): in a name,
 * « cru » is the state of the product before the steps, not of the dish.
 */
const PLAIN_RAW = new Set(["cru", "crue", "crus", "crues"]);

/* ───────────────────────── text helpers ───────────────────────── */

/** Lower case and no accents: the form that the word patterns read. */
const plain = (text: string): string =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const hasWord = (text: string, word: string): boolean =>
  new RegExp(`(^|[^a-z])${plain(word)}($|[^a-z])`).test(plain(text));

/* ───────────────────────── patient ───────────────────────── */

const patientLevel = (protocol: ResolvedProtocol): RecipeLevel => {
  const value = Number(protocol.preferences.cookingLevel);
  return value === 1 || value === 2 || value === 3
    ? value
    : DEFAULT_COOKING_LEVEL;
};

const patientEquipment = (
  protocol: ResolvedProtocol,
): ReadonlySet<RecipeEquipment> => {
  const given = recipeEquipment.filter((item) =>
    protocol.preferences.equipment.includes(item),
  );
  return new Set(given.length > 0 ? given : DEFAULT_EQUIPMENT);
};

/* ───────────────────────── recipe helpers ───────────────────────── */

type Ingredient = StructuredRecipe["ingredients"][number];
type Step = StructuredRecipe["steps"][number];
type GateEntry = { name: string; food?: GateFood };

const techniqueOf = (key: string | undefined) =>
  key === undefined ? undefined : techniques.find((entry) => entry.key === key);

const heats = (step: Step): boolean =>
  (techniqueOf(step.technique)?.equipment ?? []).some((item) =>
    HEATING.has(item),
  );

/** The ways that the gate reads an ingredient: its name, and its record. */
const entriesOf = (
  ingredient: Ingredient,
  foods: ReadonlyMap<string, GateFood>,
): GateEntry[] => {
  const food =
    ingredient.foodCode === null ? undefined : foods.get(ingredient.foodCode);
  return food && food.status === "confirmed" && food.cookable
    ? [{ name: ingredient.name }, { name: ingredient.name, food }]
    : [{ name: ingredient.name }];
};

const termNames = (term: string, entries: readonly GateEntry[]): boolean =>
  entries.some((entry) => termNamesIngredient(term, entry));

/** The steps that use the ingredient at `index` and heat. */
const cookingStepsOf = (recipe: StructuredRecipe, index: number): Step[] =>
  recipe.steps.filter(
    (step) => (step.uses ?? []).includes(index) && heats(step),
  );

/** The texts of a recipe that a person reads, with their places. */
const textsOf = (
  generated: GeneratedRecipe,
): { text: string; place: RecipeRefusal["place"]; index: number | null }[] => [
  { text: generated.title, place: "title", index: null },
  { text: generated.recipe.description, place: "description", index: null },
  ...generated.recipe.steps.map((step, index) => ({
    text: step.text,
    place: "step" as const,
    index,
  })),
];

/* ───────────────────────── the checks ───────────────────────── */

type Context = {
  input: RecipeCheckInput;
  generated: GeneratedRecipe;
  entries: GateEntry[][];
};

type Reason = Omit<RecipeRefusal, "check">;

const at = (
  code: RecipeRefusalCode,
  place: RecipeRefusal["place"],
  index: number | null = null,
): Reason => ({ code, place, index });

const ingredientsAllowed = ({ input, generated }: Context): Reason[] => {
  if (input.allowed.status !== "listed") {
    return [at("no-allowed-list", "recipe")];
  }
  const codes = new Set(input.allowed.allowed.map((food) => food.code));
  return generated.recipe.ingredients.flatMap((ingredient, index) => {
    if (ingredient.foodCode === null) {
      return [at("no-food-code", "ingredient", index)];
    }
    return codes.has(ingredient.foodCode)
      ? []
      : [at("not-allowed", "ingredient", index)];
  });
};

const textNamesListedFoods = ({ generated, entries }: Context): Reason[] => {
  const ids = new Set(
    generated.recipe.ingredients.flatMap((ingredient, index) => [
      ...parseFoodText(ingredient.name).foods,
      ...(entries[index] ?? []).flatMap((entry) =>
        entry.food?.lexiconId ? [entry.food.lexiconId] : [],
      ),
    ]),
  );
  // A text can name the family of an ingredient: « les légumes ».
  const listed = (id: string) =>
    ids.has(id) || entries.some((ingredient) => termNames(id, ingredient));
  return textsOf(generated).flatMap(({ text, place, index }) =>
    parseFoodText(text).foods.some((id) => !listed(id))
      ? [at("food-not-listed", place, index)]
      : [],
  );
};

const NUMBER_WITH_UNIT =
  /(\d+(?:[.,]\d+)?)(?:\s*(?:à|a|-|–)\s*(\d+(?:[.,]\d+)?))?\s*(kg|g|ml|cl|l|°\s*c|°|minutes?|min|heures?|h)(?![a-zà-ÿ'’])/giu;

type UnitClass = "mass" | "temperature" | "time";

const unitOf = (unit: string): { kind: UnitClass; factor: number } => {
  const word = unit.replace(/\s/g, "");
  if (word.startsWith("°")) {
    return { kind: "temperature", factor: 1 };
  }
  if (word.startsWith("min")) {
    return { kind: "time", factor: 1 };
  }
  if (word === "h" || word.startsWith("heure")) {
    return { kind: "time", factor: 60 };
  }
  const factors: Record<string, number> = { kg: 1000, g: 1, ml: 1, cl: 10, l: 1000 };
  return { kind: "mass", factor: factors[word] ?? 1 };
};

const toNumber = (text: string) => Number(text.replace(",", "."));

const textNumbersMatch = ({ generated }: Context): Reason[] => {
  const { recipe } = generated;
  const known = (value: number | null | undefined): value is number =>
    typeof value === "number" && Number.isFinite(value);
  const mass = recipe.ingredients.flatMap((ingredient) => {
    const values = [ingredient.grams, ingredient.quantity];
    if (known(ingredient.grams)) {
      values.push(ingredient.grams / recipe.portions);
    }
    if (known(ingredient.quantity) && ingredient.unit !== null) {
      const unit = unitOf(ingredient.unit);
      if (unit.kind === "mass") {
        values.push(ingredient.quantity * unit.factor);
      }
    }
    return values.filter(known);
  });
  const temperaturesOf = (steps: readonly Step[]) =>
    steps.flatMap((step) => [step.temperatureC, step.coreTemperatureC]).filter(known);
  const timesOf = (steps: readonly Step[]) =>
    steps.map((step) => step.durationMinutes).filter(known);
  const recipeTimes = [recipe.prepMinutes, recipe.cookMinutes].filter(known);

  return textsOf(generated).flatMap(({ text, place, index }) => {
    const steps =
      place === "step" && index !== null
        ? recipe.steps.slice(index, index + 1)
        : recipe.steps;
    const candidates: Record<UnitClass, number[]> = {
      mass,
      temperature: temperaturesOf(steps),
      time: place === "step" ? timesOf(steps) : [...timesOf(steps), ...recipeTimes],
    };
    for (const match of text.matchAll(NUMBER_WITH_UNIT)) {
      const unit = unitOf((match[3] ?? "").toLowerCase());
      const low = toNumber(match[1] ?? "") * unit.factor;
      const high = match[2] === undefined ? low : toNumber(match[2]) * unit.factor;
      const fits = candidates[unit.kind].some(
        (value) => value >= Math.min(low, high) - 0.5 && value <= Math.max(low, high) + 0.5,
      );
      if (!fits) {
        return [at("number-mismatch", place, index)];
      }
    }
    return [];
  });
};

const ingredientsUsed = ({ generated }: Context): Reason[] => {
  const used = new Set(generated.recipe.steps.flatMap((step) => step.uses ?? []));
  return generated.recipe.ingredients.flatMap((_, index) =>
    used.has(index) ? [] : [at("ingredient-unused", "ingredient", index)],
  );
};

const EPSILON = 1e-6;

const quantitiesInRanges = ({ generated }: Context): Reason[] => {
  const { recipe, slots } = generated;
  const skeleton = recipe.skeleton ? skeletonOf(recipe.skeleton) : null;
  if (!skeleton) {
    return [at("no-skeleton", "recipe")];
  }
  if (slots.length !== recipe.ingredients.length) {
    return [at("slots-mismatch", "recipe")];
  }
  const reasons: Reason[] = [];
  const grams = new Map<string, { total: number; first: number }>();
  recipe.ingredients.forEach((ingredient, index) => {
    const key = slots[index];
    if (key === null || key === undefined) {
      return;
    }
    if (!skeleton.slots.some((slot) => slot.key === key)) {
      reasons.push(at("unknown-slot", "ingredient", index));
      return;
    }
    if (ingredient.grams === undefined) {
      reasons.push(at("grams-missing", "ingredient", index));
      return;
    }
    const entry = grams.get(key);
    grams.set(key, {
      total: (entry?.total ?? 0) + ingredient.grams,
      first: entry?.first ?? index,
    });
  });
  const perPortion = (key: string) => {
    const entry = grams.get(key);
    return entry === undefined ? undefined : entry.total / recipe.portions;
  };
  for (const slot of skeleton.slots) {
    const value = perPortion(slot.key);
    if (value === undefined) {
      if (slot.required) {
        reasons.push(at("required-slot-missing", "recipe"));
      }
      continue;
    }
    if (value < slot.minGrams - EPSILON || value > slot.maxGrams + EPSILON) {
      reasons.push(at("grams-out-of-range", "ingredient", grams.get(slot.key)?.first ?? null));
    }
  }
  for (const ratio of skeleton.ratios) {
    const part = perPortion(ratio.slot);
    const per = perPortion(ratio.per);
    if (part === undefined || per === undefined || per === 0) {
      continue;
    }
    const value = part / per;
    if (value < ratio.min - EPSILON || value > ratio.max + EPSILON) {
      reasons.push(at("ratio-out-of-range", "recipe"));
    }
  }
  return reasons;
};

const cookingStepsComplete = ({ generated }: Context): Reason[] =>
  generated.recipe.steps.flatMap((step, index) => {
    const technique = techniqueOf(step.technique);
    if (!technique || !heats(step)) {
      return [];
    }
    const reasons: Reason[] = [];
    if (step.durationMinutes === null) {
      reasons.push(at("duration-missing", "step", index));
    }
    if (technique.equipment.includes("oven") && step.temperatureC === null) {
      reasons.push(at("oven-temperature-missing", "step", index));
    }
    return reasons;
  });

/** The form of a food that a core-temperature rule covers. */
const formFits = (
  form: (typeof coreTemperatureRules)[number]["form"],
  words: string,
): boolean => {
  const minced = /\bhache|\bsaucisse/.test(words);
  const whole = /\bentier|\bentiere/.test(words);
  if (form === "minced") {
    return minced;
  }
  if (form === "whole") {
    return whole;
  }
  if (form === "pieces") {
    return !minced && !whole;
  }
  return true;
};

const foodSafety = ({ input, generated, entries }: Context): Reason[] => {
  const { recipe } = generated;
  const flags = input.protocol.safety.riskProfile.flags;
  const reasons: Reason[] = [];

  recipe.ingredients.forEach((ingredient, index) => {
    const own = entries[index] ?? [];
    const words = plain(`${ingredient.name} ${ingredient.note}`);
    const cookedAlready = COOKED_WORDS.test(plain(ingredient.name));
    const cooking = cookingStepsOf(recipe, index);

    // The core temperature of a food that a rule covers.
    if (!cookedAlready) {
      const minimum = coreTemperatureRules
        .filter(
          (rule) =>
            rule.foods.length > 0 &&
            formFits(rule.form, words) &&
            rule.foods.some((term) => termNames(term, own)),
        )
        .map((rule) => minCoreTemperatureFor(rule.id, flags));
      if (minimum.length > 0) {
        const reached = cooking
          .map((step) => step.coreTemperatureC)
          .filter((value): value is number => value !== undefined);
        if (reached.length === 0) {
          reasons.push(at("core-temperature-missing", "ingredient", index));
        } else if (Math.max(...reached) < Math.max(...minimum)) {
          reasons.push(at("core-temperature-low", "ingredient", index));
        }
      }
    }

    // The foods that a pregnancy excludes.
    if (flags.includes(PREGNANCY_FLAG)) {
      const rawWordIn = (text: string, all: boolean) =>
        RAW_WORDS.some((word) => (all || !PLAIN_RAW.has(word)) && hasWord(text, word));
      const excluded = pregnancyExclusions.some((exclusion) => {
        if (!exclusion.foods.some((term) => termNames(term, own))) {
          return false;
        }
        if (exclusion.when === "always") {
          return true;
        }
        // Raw milk is a product, not a dish that a step does not cook.
        if (exclusion.id === "lait-cru") {
          return rawWordIn(`${ingredient.name} ${ingredient.note}`, true);
        }
        return (
          rawWordIn(ingredient.note, true) ||
          rawWordIn(ingredient.name, false) ||
          (!cookedAlready && cooking.length === 0)
        );
      });
      if (excluded) {
        reasons.push(at("pregnancy-exclusion", "ingredient", index));
      }
    }
  });

  // Rice: a recipe does not reheat it twice.
  const hasRice = entries.some((own) => termNames("riz", own));
  const reheats = recipe.steps
    .map((step) => (plain(step.text).match(/rechauff/g) ?? []).length)
    .reduce((sum, count) => sum + count, 0);
  if (hasRice && reheats >= 2) {
    reasons.push(at("rice-reheated-twice", "recipe"));
  }
  return reasons;
};

const levelFits = ({ input, generated }: Context): Reason[] => {
  const level = patientLevel(input.protocol);
  const reasons: Reason[] = [];
  if (generated.recipe.level === undefined) {
    reasons.push(at("level-missing", "recipe"));
  } else if (generated.recipe.level > level) {
    reasons.push(at("level-too-high", "recipe"));
  }
  generated.recipe.steps.forEach((step, index) => {
    if (step.technique === undefined) {
      reasons.push(at("technique-missing", "step", index));
      return;
    }
    const technique = techniqueOf(step.technique);
    if (!technique) {
      reasons.push(at("technique-unknown", "step", index));
    } else if (technique.level > level) {
      reasons.push(at("technique-too-hard", "step", index));
    }
  });
  return reasons;
};

const equipmentFits = ({ input, generated }: Context): Reason[] => {
  const owned = patientEquipment(input.protocol);
  const reasons: Reason[] = [];
  if ((generated.recipe.equipment ?? []).some((item) => !owned.has(item))) {
    reasons.push(at("equipment-missing", "recipe"));
  }
  generated.recipe.steps.forEach((step, index) => {
    const needs = techniqueOf(step.technique)?.equipment ?? [];
    if (needs.some((item) => !owned.has(item))) {
      reasons.push(at("equipment-missing", "step", index));
    }
  });
  return reasons;
};

const noDietWords = ({ input, generated }: Context): Reason[] => {
  if (!input.protocol.safety.riskProfile.flags.includes(ED_FLAG)) {
    return [];
  }
  return textsOf(generated).flatMap(({ text, place, index }) =>
    DIET_WORD_PATTERNS.some((pattern) => pattern.test(plain(text)))
      ? [at("diet-word", place, index)]
      : [],
  );
};

const gatePasses = ({ input, generated }: Context): Reason[] => {
  const verdict = checkCompatibility(
    input.safety,
    recipeGateItem(generated.recipe, input.foods),
    input.date,
  );
  if (verdict.status === "incompatible") {
    return [at("gate-incompatible", "recipe")];
  }
  return verdict.status === "uncertain" ? [at("gate-uncertain", "recipe")] : [];
};

/** The checks of one recipe, in the order of the contract. The gate is last. */
const RECIPE_RUN: readonly [RecipeCheckId, (context: Context) => Reason[]][] = [
  ["ingredients-allowed", ingredientsAllowed],
  ["text-names-listed-foods", textNamesListedFoods],
  ["text-numbers-match", textNumbersMatch],
  ["ingredients-used", ingredientsUsed],
  ["quantities-in-ranges", quantitiesInRanges],
  ["cooking-steps-complete", cookingStepsComplete],
  ["food-safety", foodSafety],
  ["level-fits", levelFits],
  ["equipment-fits", equipmentFits],
  ["no-diet-words", noDietWords],
  ["gate-passes", gatePasses],
];

/* ───────────────────────── the day ───────────────────────── */

const dayTargets = (input: RecipeCheckInput): RecipeRefusal[] => {
  const reason = (
    code: RecipeRefusalCode,
    place: RecipeRefusal["place"] = "day",
    index: number | null = null,
  ): RecipeRefusal => ({ check: "day-targets", code, place, index });
  if (input.recipes.length === 0) {
    return [reason("no-recipe")];
  }
  const { energyKcal, proteinGrams } = input.protocol.parameters;
  const reasons: RecipeRefusal[] = [];
  if (energyKcal === null || energyKcal <= 0) {
    reasons.push(reason("no-energy-target"));
  }
  if (proteinGrams === null || proteinGrams <= 0) {
    reasons.push(reason("no-protein-target"));
  }
  let energy = 0;
  let protein = 0;
  input.recipes.forEach(({ recipe }, index) => {
    const nutrients = computeRecipeNutrients({
      ingredients: nutrientIngredientsOf(recipe),
      values: input.values,
      portions: recipe.portions,
    });
    if (!nutrients.energy.ok || !nutrients.protein.ok) {
      reasons.push(reason("coverage-too-low", "recipe", index));
      return;
    }
    energy += nutrients.energy.portion;
    protein += nutrients.protein.portion;
  });
  if (reasons.length > 0 || energyKcal === null || proteinGrams === null) {
    return reasons;
  }
  if (protein < proteinGrams) {
    reasons.push(reason("protein-below-target"));
  }
  if (Math.abs(energy - energyKcal) > energyKcal * ENERGY_TOLERANCE) {
    reasons.push(reason("energy-out-of-tolerance"));
  }
  return reasons;
};

/* ───────────────────────── the function ───────────────────────── */

const verdictOf = (reasons: RecipeRefusal[]) => ({
  status: reasons.length === 0 ? ("accepted" as const) : ("refused" as const),
  reasons,
});

/**
 * Checks the generated recipes of one day for one patient. Each recipe and
 * the day get « accepted » or the list of the reasons of the refusal.
 */
export const checkGeneratedRecipes = (input: RecipeCheckInput): RecipeCheck => {
  const recipes = input.recipes.map((generated) => {
    const context: Context = {
      input,
      generated,
      entries: generated.recipe.ingredients.map((ingredient) =>
        entriesOf(ingredient, input.foods),
      ),
    };
    return verdictOf(
      RECIPE_RUN.flatMap(([check, run]) =>
        run(context).map((reason) => ({ check, ...reason })),
      ),
    );
  });
  const day = verdictOf(dayTargets(input));
  const accepted =
    day.status === "accepted" &&
    recipes.every((recipe) => recipe.status === "accepted");
  return {
    date: input.date,
    status: accepted ? "accepted" : "refused",
    recipes,
    day,
  };
};

/**
 * The result of each check of the contract, for the journal. A reason is a
 * list of codes with the place of the recipe (`r0:not-allowed`), never a text.
 */
export const recipeCheckChecks = (output: RecipeCheck): RemiStageCheck[] => {
  const all = [
    ...output.recipes.flatMap((recipe, index) =>
      recipe.reasons.map((reason) => ({ ...reason, where: `r${index}` })),
    ),
    ...output.day.reasons.map((reason) => ({ ...reason, where: "day" })),
  ];
  return RECIPE_CHECKS.map((id) => {
    const failed = all.filter((reason) => reason.check === id);
    return {
      id,
      result: failed.length === 0 ? "pass" : "fail",
      reason:
        failed.length === 0
          ? null
          : [...new Set(failed.map((reason) => `${reason.where}:${reason.code}`))]
              .slice(0, 10)
              .join(","),
    };
  });
};
