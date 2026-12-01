/**
 * The assembler — REM-194, stage 2 of `.icm/docs/research/recipe-generation.md`.
 *
 * A skeleton, a food for each filled slot, a flavour profile, a level and the
 * targets of the meal give a complete structured recipe: grams inside the
 * ranges of the skeleton, the steps of the level, the equipment, and the
 * nutrients. No model, no database and no clock: the same input always gives
 * the same recipe.
 *
 * The decisions of Jamie, 2026-12-01:
 * - Q1: with no variant at the level asked, the highest variant below it. A
 *   level below the lowest variant is refused.
 * - Q2: each spice of the profile is an ingredient with no quantity
 *   (« selon le goût »), named in the step that names the profile spices. A
 *   variant that never names them gets no spice line. The line carries the
 *   CIQUAL code of the spice (REM-243), so the check and the gate read it.
 * - Q3: an empty optional slot leaves the sentence (`text.ts`).
 * - Q4: the grams are for `portions` portions (default 1). The ranges of the
 *   skeleton are for one portion.
 *
 * The assembler trusts the foods that it receives: they come from the list of
 * allowed foods (REM-196). The check of a generated recipe (REM-195) and the
 * compatibility gate run after it. It does not read the « vérifié » mark: the
 * service that stores the recipe sets it (REM-193). It writes no title: the
 * title is a column of the table, and the model writes it (REM-198).
 */
import type { FoodNutrientValues, RecipeNutrients } from "../recipe-nutrients";
import { computeRecipeNutrients } from "../recipe-nutrients";
import type { FlavourProfile, Skeleton, Technique } from "../recipe-skeletons";
import {
  flavourProfiles,
  skeletonProblems,
  techniques as techniqueTable,
  variantEquipment,
} from "../recipe-skeletons";
import { err, ok, type Result } from "../result";
import {
  recipeLevels,
  structuredRecipeSchema,
  type RecipeIngredient,
  type RecipeLevel,
  type RecipeStep,
  type StructuredRecipe,
} from "../structured-recipe";
import { portionGrams, type MealPortionTargets } from "./quantities";
import { stepText, type Mention } from "./text";

/** One chosen food: a CIQUAL food with a confirmed record. */
export type AssemblyFood = {
  /** The CIQUAL code of the food. */
  foodCode: string;
  /** The French name that the patient reads: « pois chiches ». */
  name: string;
  /** The CIQUAL values for 100 g, for the grams and the nutrients. */
  values: FoodNutrientValues;
};

export type AssemblyInput = {
  skeleton: Skeleton;
  /** One food for each filled slot, by slot key. No key: an empty slot. */
  foods: Readonly<Record<string, AssemblyFood>>;
  /** The key of a flavour profile that the skeleton accepts. */
  profile: string;
  /** The cooking level of the patient. */
  level: RecipeLevel;
  /** The targets of one portion of the meal (`mealTargets`, REM-197). */
  targets: MealPortionTargets;
  /** The number of portions. Absent: 1. */
  portions?: number;
  /** The tables. Absent: the tables of REM-193. A test gives its own. */
  tables?: {
    techniques: readonly Technique[];
    profiles: readonly FlavourProfile[];
  };
};

export type AssembledRecipe = {
  recipe: StructuredRecipe;
  nutrients: RecipeNutrients;
};

/**
 * Why the assembler refuses an input. Each one is a fault of the caller, not
 * of the patient.
 */
export type AssemblyRefusal =
  | "skeleton_unsound"
  | "unknown_slot"
  | "missing_required_slot"
  | "profile_not_permitted"
  | "level_not_permitted"
  | "invalid_portions"
  | "invalid_targets"
  | "invalid_recipe";

/** The note of a spice line. */
export const SPICE_NOTE = "selon le goût";

const MAX_PORTIONS = 50;

const isPositive = (value: number): boolean =>
  Number.isFinite(value) && value > 0;

export const assembleRecipe = (
  input: AssemblyInput,
): Result<AssembledRecipe, AssemblyRefusal> => {
  const { skeleton, foods } = input;
  const techniques = input.tables?.techniques ?? techniqueTable;
  const profiles = input.tables?.profiles ?? flavourProfiles;
  const portions = input.portions ?? 1;

  if (skeletonProblems(skeleton, techniques, profiles).length > 0) {
    return err(
      "skeleton_unsound",
      `the skeleton ${skeleton.key} has integrity problems`,
    );
  }
  const unknown = Object.keys(foods).filter(
    (key) => !skeleton.slots.some((slot) => slot.key === key),
  );
  if (unknown.length > 0) {
    return err(
      "unknown_slot",
      `no slot ${unknown.join(", ")} in ${skeleton.key}`,
    );
  }
  const missing = skeleton.slots.filter(
    (slot) => slot.required && foods[slot.key] === undefined,
  );
  if (missing.length > 0) {
    return err(
      "missing_required_slot",
      `the slot ${missing.map(({ key }) => key).join(", ")} needs a food`,
    );
  }
  const profile = skeleton.profiles.includes(input.profile)
    ? profiles.find(({ key }) => key === input.profile)
    : undefined;
  if (profile === undefined) {
    return err(
      "profile_not_permitted",
      `${skeleton.key} does not accept the profile ${input.profile}`,
    );
  }
  if (!recipeLevels.includes(input.level)) {
    return err(
      "level_not_permitted",
      `the level ${input.level} is not 1, 2 or 3`,
    );
  }
  // Q1: the highest variant at or below the level asked.
  const variant = [...skeleton.variants]
    .filter(({ level }) => level <= input.level)
    .sort((a, b) => b.level - a.level)[0];
  if (variant === undefined) {
    return err(
      "level_not_permitted",
      `${skeleton.key} has no variant at level ${input.level} or below`,
    );
  }
  if (!Number.isInteger(portions) || portions < 1 || portions > MAX_PORTIONS) {
    return err("invalid_portions", "the number of portions runs from 1 to 50");
  }
  if (!isPositive(input.targets.energy) || !isPositive(input.targets.protein)) {
    return err(
      "invalid_targets",
      "the energy and protein targets must be above 0",
    );
  }

  /* The grams: one portion, then the number of portions. */
  const filled = skeleton.slots.flatMap((slot) => {
    const food = foods[slot.key];
    return food === undefined ? [] : [{ slot, food }];
  });
  const grams = portionGrams(
    filled.map(({ slot, food }) => ({ slot, values: food.values })),
    skeleton.ratios,
    input.targets,
  );

  /* The steps, with the names in place. */
  const names = new Map(filled.map(({ slot, food }) => [slot.key, food.name]));
  const steps = variant.steps.flatMap((step) => {
    const result = stepText({
      text: step.text,
      names,
      spices: profile.spices.map(({ name }) => name),
    });
    return result.text === null
      ? []
      : [{ step, text: result.text, mentions: result.mentions }];
  });
  const namesSpices = steps.some(({ mentions }) =>
    mentions.some(({ kind }) => kind === "spices"),
  );

  /* The ingredients: the filled slots in their order, then the spices. */
  const ingredients: RecipeIngredient[] = filled.map(({ slot, food }) => {
    const weight = (grams.get(slot.key) ?? slot.minGrams) * portions;
    return {
      quantity: weight,
      unit: "g",
      name: food.name,
      note: "",
      foodCode: food.foodCode,
      grams: weight,
    };
  });
  const slotPlace = new Map(filled.map(({ slot }, index) => [slot.key, index]));
  const spicePlaces: number[] = [];
  if (namesSpices) {
    for (const spice of profile.spices) {
      spicePlaces.push(ingredients.length);
      ingredients.push({
        quantity: null,
        unit: null,
        name: spice.name,
        note: SPICE_NOTE,
        foodCode: spice.foodCode,
      });
    }
  }
  const placesOf = (mentions: readonly Mention[]): number[] =>
    mentions.flatMap((mention) =>
      mention.kind === "spices"
        ? spicePlaces
        : [slotPlace.get(mention.key) ?? -1].filter((place) => place >= 0),
    );

  const recipeSteps: RecipeStep[] = steps.map(({ step, text, mentions }) => ({
    text,
    temperatureC: step.temperatureC,
    durationMinutes: step.minutes?.max ?? null,
    technique: step.technique,
    uses: [...new Set(placesOf(mentions))].sort((a, b) => a - b),
  }));

  /* The times: a step with equipment cooks. The others prepare. */
  const cooks = (technique: string): boolean =>
    techniques.some(
      ({ key, equipment }) => key === technique && equipment.length > 0,
    );
  const minutesOf = (cooking: boolean): number | null => {
    const kept = steps.filter(({ step }) => cooks(step.technique) === cooking);
    return kept.length === 0
      ? null
      : kept.reduce((sum, { step }) => sum + (step.minutes?.max ?? 0), 0);
  };

  const parsed = structuredRecipeSchema.safeParse({
    description: skeleton.description,
    prepMinutes: minutesOf(false),
    cookMinutes: minutesOf(true),
    portions,
    meals: skeleton.meals,
    seasons: [],
    ingredients,
    steps: recipeSteps,
    skeleton: skeleton.key,
    level: variant.level,
    equipment: variantEquipment(
      { ...variant, steps: steps.map(({ step }) => step) },
      techniques,
    ),
  });
  if (!parsed.success) {
    return err(
      "invalid_recipe",
      parsed.error.issues[0]?.message ?? "the recipe is not valid",
    );
  }

  // A line with no weight (a spice) adds nothing to the nutrients: it is not
  // weighed, and a pinch carries no energy that counts.
  const nutrients = computeRecipeNutrients({
    ingredients: parsed.data.ingredients.flatMap(
      ({ foodCode, grams: weight }) =>
        weight === undefined ? [] : [{ foodCode, grams: weight }],
    ),
    values: new Map(filled.map(({ food }) => [food.foodCode, food.values])),
    portions,
  });

  return ok({ recipe: parsed.data, nutrients });
};
