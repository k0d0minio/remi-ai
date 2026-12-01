/**
 * The pure parts of the generation of one recipe — REM-198. The service
 * `generate.ts` reads the data and calls the model. This file decides, with no
 * I/O and no clock:
 *
 * - the meal: the next meal that the patient takes (Q1)
 * - the skeleton: the one that the patient had least recently for the meal (Q2)
 * - the slots and their options: the allowed foods of the role of each slot
 * - the targets of the meal: the table of the meal shares (REM-197), else the
 *   middle of the ranges of the skeleton (Q3)
 * - the recipe after the writing: the texts of the model in the assembled
 *   recipe, and no other change (AC 2)
 */

import type {
  AllowedFoods,
  RecipeChoiceSlot,
  RecipeWritingReply,
} from "@remi/agent";
import { writingStepKey } from "@remi/agent";

import type { DishRole } from "../../../shared/food-record";
import { mealSlots, type MealSlot } from "../../../shared/meal-configuration";
import type { MealTargets } from "../../../shared/meal-shares";
import type { MealPortionTargets } from "../../../shared/recipe-assembly";
import {
  usableAmount,
  type FoodNutrientValues,
} from "../../../shared/recipe-nutrients";
import type { Skeleton } from "../../../shared/recipe-skeletons";
import type { StructuredRecipe } from "../../../shared/structured-recipe";

/* ───────────────────────── the meal (Q1) ───────────────────────── */

/**
 * The hour (Brussels) before which each meal is still to come. After the hour
 * of the dinner, the next meal is the first meal of the next day.
 */
const MEAL_ENDS: Record<MealSlot, number> = {
  breakfast: 10,
  lunch: 14,
  snack: 17,
  dinner: 21,
};

/** The meals in French, for the user text of the model. */
export const MEAL_WORDS: Record<MealSlot, string> = {
  breakfast: "petit-déjeuner",
  lunch: "déjeuner",
  snack: "collation",
  dinner: "dîner",
};

/**
 * The next meal that the patient takes. `active` is empty when no meal
 * configuration is validated: each meal then counts. `today` is the day of
 * `hour`.
 */
export const nextMeal = (
  active: readonly MealSlot[],
  hour: number,
): { meal: MealSlot; tomorrow: boolean } => {
  const meals = mealSlots.filter(
    (meal) => active.length === 0 || active.includes(meal),
  );
  const later = meals.find((meal) => hour < MEAL_ENDS[meal]);
  if (later !== undefined) {
    return { meal: later, tomorrow: false };
  }
  return { meal: meals[0] ?? "lunch", tomorrow: true };
};

/* ───────────────────────── the skeleton (Q2) ───────────────────────── */

/**
 * The skeleton that the patient had least recently for this meal. A skeleton
 * that the patient never had comes first, in the order of the data. `history`
 * is the skeleton and the day of each recent recipe of the meal.
 */
export const pickSkeleton = (
  candidates: readonly Skeleton[],
  history: readonly { skeleton: string | undefined; plannedOn: string }[],
): Skeleton | null => {
  const last = new Map<string, string>();
  for (const { skeleton, plannedOn } of history) {
    if (skeleton === undefined) {
      continue;
    }
    const seen = last.get(skeleton);
    if (seen === undefined || plannedOn > seen) {
      last.set(skeleton, plannedOn);
    }
  }
  const ranked = candidates
    .map((skeleton, order) => ({
      skeleton,
      order,
      last: last.get(skeleton.key) ?? "",
    }))
    .sort((a, b) =>
      a.last === b.last ? a.order - b.order : a.last < b.last ? -1 : 1,
    );
  return ranked[0]?.skeleton ?? null;
};

/* ───────────────────────── the slots ───────────────────────── */

/**
 * The slots of the skeleton, each with the allowed foods of its role. A food
 * with no role is never an option.
 */
export const choiceSlots = (
  skeleton: Skeleton,
  allowed: AllowedFoods["allowed"],
  roles: ReadonlyMap<string, DishRole>,
): RecipeChoiceSlot[] =>
  skeleton.slots.map((slot) => ({
    key: slot.key,
    label: slot.label,
    required: slot.required,
    options: allowed.filter((food) => roles.get(food.code) === slot.role),
  }));

/** True when each required slot has one option at least. */
export const slotsCanBeFilled = (slots: readonly RecipeChoiceSlot[]) =>
  slots.every((slot) => !slot.required || slot.options.length > 0);

/* ───────────────────────── the targets (Q3) ───────────────────────── */

/**
 * The targets of one portion of the meal. The table of the meal shares
 * (REM-197) gives them from the validated values of the day. With no validated
 * value, the targets are the nutrients of the middle of the range of each
 * filled slot: the assembler then stays near the middle. Null when neither
 * gives a positive energy and a positive protein.
 */
export const portionTargets = (
  meal: MealSlot,
  table: MealTargets,
  skeleton: Skeleton,
  chosen: ReadonlyMap<string, FoodNutrientValues>,
): MealPortionTargets | null => {
  const row = table.meals.find((entry) => entry.meal === meal);
  if (
    table.energy === "ok" &&
    table.protein === "ok" &&
    row !== undefined &&
    (row.energyKcal ?? 0) > 0 &&
    (row.proteinG ?? 0) > 0
  ) {
    return { energy: row.energyKcal ?? 0, protein: row.proteinG ?? 0 };
  }
  let energy = 0;
  let protein = 0;
  for (const slot of skeleton.slots) {
    const values = chosen.get(slot.key);
    if (values === undefined) {
      continue;
    }
    const grams = (slot.minGrams + slot.maxGrams) / 2;
    const per100 = (key: "energy" | "protein") => {
      const value = values[key];
      return value === undefined ? 0 : (usableAmount(value) ?? 0);
    };
    energy += (per100("energy") * grams) / 100;
    protein += (per100("protein") * grams) / 100;
  }
  return energy > 0 && protein > 0 ? { energy, protein } : null;
};

/* ───────────────────────── the writing ───────────────────────── */

/**
 * The assembled recipe with the texts of the model. Only the text of each
 * step changes: the ingredients, their names and quantities, the times and the
 * temperatures stay as the assembler gave them (AC 2). Null when the reply has
 * no text for a step.
 */
export const applyWriting = (
  recipe: StructuredRecipe,
  reply: RecipeWritingReply,
): { title: string; recipe: StructuredRecipe } | null => {
  const texts = recipe.steps.map((_, index) =>
    (reply.steps[writingStepKey(index)] ?? "").trim(),
  );
  const title = reply.title.trim();
  if (title === "" || texts.some((text) => text === "")) {
    return null;
  }
  return {
    title,
    recipe: {
      ...recipe,
      steps: recipe.steps.map((step, index) => ({
        ...step,
        text: texts[index] ?? step.text,
      })),
    },
  };
};
