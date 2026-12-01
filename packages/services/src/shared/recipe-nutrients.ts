/**
 * The energy and the macronutrients of a recipe, from CIQUAL — REM-191,
 * REM-235.
 *
 * The calculation is code. A model never gives a nutrient value (plan of
 * `.icm/docs/research/recipe-generation.md`, section 9). The result is an
 * « estimation » in the sense of D-30, and a screen shows it with that word.
 *
 * Each CIQUAL value keeps its state (REM-235): measured, « traces », « < x »
 * or missing. A missing value never counts as 0. A total carries its
 * coverage: the share of the weight of the ingredients that has a usable
 * value for that component. A check refuses a total below
 * `NUTRIENT_COVERAGE_THRESHOLD`: the component is then null (« Non calculé »).
 * The rules come from annex B of `.icm/docs/research/flux-alimentaire-patient`
 * (rule 3) and from `.icm/docs/design/moteur-nutritionnel.md` §7.7.
 *
 * DEBT — raw or cooked form. The grams of an ingredient are read as the
 * weight of the food in the form that its CIQUAL code names: « Riz blanc,
 * cru » counts the grams as raw rice, « Riz blanc, cuit » as cooked rice. A
 * recipe gives the weight of a food as it is bought, thus the code of an
 * ingredient must name the raw form, or the water is counted twice. The code
 * does not check that the form of the code agrees with the form of the
 * weight, and it applies no yield factor and no retention factor. The console
 * shows the CIQUAL name of each food, so that the practitioner reads the form.
 * Vitamins and minerals are out of scope for the same reason: they need
 * retention factors.
 *
 * The module is isomorphic. It reads no table and no clock.
 */
import type { FoodNutrient } from "../db/models/food";
import { formatNumber } from "./format";
import type { RecipeIngredient, StructuredRecipe } from "./structured-recipe";

/* ───────────────────────── vocabulary ───────────────────────── */

export const recipeNutrientKeys = [
  "energy",
  "protein",
  "carbohydrate",
  "fat",
  "fibre",
] as const;

export type RecipeNutrientKey = (typeof recipeNutrientKeys)[number];

type RecipeNutrientSource = {
  /** The French text that the practitioner reads. */
  label: string;
  unit: "kcal" | "g";
  /**
   * The CIQUAL component codes that carry the value for 100 g, the preferred
   * one first. The codes are those of the Ciqual 2025 `const` file.
   */
  codes: readonly string[];
};

export const recipeNutrientSources: Readonly<
  Record<RecipeNutrientKey, RecipeNutrientSource>
> = {
  // 328 is the energy of Regulation (EU) No 1169/2011 in kcal. 333 is the
  // energy with the Jones factor in kcal: the fallback when 328 is absent.
  energy: { label: "Énergie", unit: "kcal", codes: ["328", "333"] },
  // The same two codes, in the same order, as `nutrientComponents`.
  protein: { label: "Protéines", unit: "g", codes: ["25000", "25003"] },
  carbohydrate: { label: "Glucides", unit: "g", codes: ["31000"] },
  fat: { label: "Lipides", unit: "g", codes: ["40000"] },
  fibre: { label: "Fibres", unit: "g", codes: ["34100"] },
};

/* ───────────────────────── value states ───────────────────────── */

/**
 * The state of one CIQUAL value for 100 g.
 *
 * - `measured`: a number.
 * - `traces`: detected but too small to quantify. It counts as 0.
 * - `less_than`: below the limit `limit`. It counts as `limit / 2` (Q1 of
 *   REM-235, Jamie, 2026-12-01).
 * - `missing`: CIQUAL has no value (« - »). It never counts as 0: the weight
 *   of the food is not covered.
 */
export type NutrientValue =
  | { readonly state: "measured"; readonly per100g: number }
  | { readonly state: "traces" }
  | { readonly state: "less_than"; readonly limit: number }
  | { readonly state: "missing" };

export type NutrientValueState = NutrientValue["state"];

export const MISSING_VALUE: NutrientValue = { state: "missing" };

/** A measured value. A value that is not a finite amount ≥ 0 is missing. */
export const measuredValue = (per100g: number): NutrientValue =>
  isAmount(per100g) ? { state: "measured", per100g } : MISSING_VALUE;

/**
 * The amount for 100 g that a sum uses, or null for a missing value.
 */
export const usableAmount = (value: NutrientValue): number | null => {
  switch (value.state) {
    case "measured":
      return value.per100g;
    case "traces":
      return 0;
    case "less_than":
      return value.limit / 2;
    case "missing":
      return null;
  }
};

/**
 * The minimum share of the weight of the ingredients that must have a usable
 * value, for each component (Q2 of REM-235, Jamie, 2026-12-01).
 */
export const NUTRIENT_COVERAGE_THRESHOLD = 0.95;

/* ───────────────────────── input ───────────────────────── */

/**
 * One ingredient as the calculation reads it. This type is the contract of
 * the module: REM-190 (quantities in grams) and REM-192 (the extended recipe
 * structure) give this shape, and the calculation does not change.
 */
export type NutrientIngredient = {
  /** The CIQUAL code of the food, or null when the food is not matched. */
  foodCode: string | null;
  /** The weight in grams, or null when the weight is not known. */
  grams: number | null;
};

/** The values of one food for 100 g. An absent key is a missing value. */
export type FoodNutrientValues = Readonly<
  Partial<Record<RecipeNutrientKey, NutrientValue>>
>;

/** The values of each food of a recipe, by CIQUAL code. */
export type CiqualValues = ReadonlyMap<string, FoodNutrientValues>;

export type RecipeNutrientsInput = {
  ingredients: readonly NutrientIngredient[];
  values: CiqualValues;
  /** The number of portions that the quantities are written for. */
  portions: number;
};

/* ───────────────────────── result ───────────────────────── */

/**
 * The sum of one component over the ingredients of a recipe, before the
 * coverage check.
 */
export type NutrientSum = {
  /** The sum of the covered ingredients, for the whole recipe. */
  total: number;
  /**
   * The share of the weight of the ingredients that has a usable value, from
   * 0 to 1. An ingredient with no CIQUAL code, or with a missing value, is not
   * covered.
   */
  coverage: number;
  /** True when one counted value is « traces ». */
  traces: boolean;
  /** True when one counted value is « < x ». */
  lessThan: boolean;
};

export type NutrientAmount = {
  /** For the whole recipe. Not rounded: `formatRecipeNutrient` rounds. */
  recipe: number;
  /** For one portion. */
  portion: number;
  /** The coverage of the total, from 0 to 1. See `NutrientSum`. */
  coverage: number;
  traces: boolean;
  lessThan: boolean;
};

/**
 * Why a component has no amount.
 *
 * - `no_input`: no ingredient, or a number of portions that is not valid.
 * - `weight_unknown`: one ingredient has no weight in grams, thus the weight
 *   of the recipe and the coverage are not known.
 * - `coverage_below_threshold`: the check refused the total.
 */
export type NutrientRefusal =
  | "no_input"
  | "weight_unknown"
  | "coverage_below_threshold";

/**
 * The result for one component: an amount, or the reason that there is none.
 * `coverage` is given in the two cases, when it is known.
 */
export type NutrientResult =
  | ({ readonly ok: true } & NutrientAmount)
  | {
      readonly ok: false;
      readonly reason: NutrientRefusal;
      /** The coverage, from 0 to 1, or null when it is not known. */
      readonly coverage: number | null;
    };

export type RecipeNutrients = Readonly<
  Record<RecipeNutrientKey, NutrientResult>
>;

/* ───────────────────────── the calculation ───────────────────────── */

function isAmount(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

const isWeight = (grams: number | null): grams is number =>
  typeof grams === "number" && Number.isFinite(grams) && grams > 0;

/**
 * The sum of one component over all the ingredients, with its coverage, or
 * null when one ingredient has no valid weight.
 */
export const nutrientSum = (
  key: RecipeNutrientKey,
  ingredients: readonly NutrientIngredient[],
  values: CiqualValues,
): NutrientSum | null => {
  let total = 0;
  let weight = 0;
  let covered = 0;
  let traces = false;
  let lessThan = false;
  for (const { foodCode, grams } of ingredients) {
    if (!isWeight(grams)) {
      return null;
    }
    weight += grams;
    const value =
      (foodCode === null ? undefined : values.get(foodCode)?.[key]) ??
      MISSING_VALUE;
    const per100g = usableAmount(value);
    if (per100g === null || !isAmount(per100g)) {
      continue;
    }
    covered += grams;
    total += (per100g * grams) / 100;
    traces ||= value.state === "traces";
    lessThan ||= value.state === "less_than";
  }
  if (weight === 0) {
    return null;
  }
  return { total, coverage: covered / weight, traces, lessThan };
};

/**
 * The coverage check: true when the coverage of a sum reaches the threshold.
 * The step `controle` of the engine (REM-195) calls it too.
 */
export const coverageAccepted = (
  sum: Pick<NutrientSum, "coverage">,
  threshold: number = NUTRIENT_COVERAGE_THRESHOLD,
): boolean => sum.coverage >= threshold;

/**
 * The energy (kcal), protein, carbohydrate, fat and fibre (g) of a recipe,
 * for the recipe and for one portion, each with its coverage.
 *
 * A component has no amount when the recipe has no ingredient, when the
 * number of portions is not valid, when one ingredient has no weight, or when
 * its coverage is below the threshold.
 */
export const computeRecipeNutrients = ({
  ingredients,
  values,
  portions,
}: RecipeNutrientsInput): RecipeNutrients => {
  const resultOf = (key: RecipeNutrientKey): NutrientResult => {
    if (
      ingredients.length === 0 ||
      !Number.isFinite(portions) ||
      portions <= 0
    ) {
      return { ok: false, reason: "no_input", coverage: null };
    }
    const sum = nutrientSum(key, ingredients, values);
    if (sum === null) {
      return { ok: false, reason: "weight_unknown", coverage: null };
    }
    if (!coverageAccepted(sum)) {
      return {
        ok: false,
        reason: "coverage_below_threshold",
        coverage: sum.coverage,
      };
    }
    return {
      ok: true,
      recipe: sum.total,
      portion: sum.total / portions,
      coverage: sum.coverage,
      traces: sum.traces,
      lessThan: sum.lessThan,
    };
  };
  return {
    energy: resultOf("energy"),
    protein: resultOf("protein"),
    carbohydrate: resultOf("carbohydrate"),
    fat: resultOf("fat"),
    fibre: resultOf("fibre"),
  };
};

/* ───────────────────────── CIQUAL rows ───────────────────────── */

type NutrientRow = Pick<FoodNutrient, "componentCode" | "value" | "marker">;

/**
 * One CIQUAL row as a value with its state. The import stores the state in
 * `marker` (REM-191): `exact`, `traces`, `less_than` or `not_determined`.
 * A row whose number is not usable is missing.
 */
export const nutrientValueOf = (row: NutrientRow): NutrientValue => {
  switch (row.marker) {
    case "exact":
      return isAmount(row.value) ? measuredValue(row.value) : MISSING_VALUE;
    case "traces":
      return { state: "traces" };
    case "less_than":
      return isAmount(row.value)
        ? { state: "less_than", limit: row.value }
        : MISSING_VALUE;
    default:
      return MISSING_VALUE;
  }
};

/**
 * The CIQUAL rows of one food as the values of the calculation. For each
 * component, the first code of `recipeNutrientSources` that has a value that
 * is not missing wins.
 */
export const foodNutrientValuesOf = (
  rows: readonly NutrientRow[],
): Required<FoodNutrientValues> => {
  const byCode = new Map(
    rows.map((row) => [row.componentCode, nutrientValueOf(row)]),
  );
  const valueOf = (key: RecipeNutrientKey): NutrientValue => {
    for (const code of recipeNutrientSources[key].codes) {
      const value = byCode.get(code);
      if (value !== undefined && value.state !== "missing") {
        return value;
      }
    }
    return MISSING_VALUE;
  };
  return {
    energy: valueOf("energy"),
    protein: valueOf("protein"),
    carbohydrate: valueOf("carbohydrate"),
    fat: valueOf("fat"),
    fibre: valueOf("fibre"),
  };
};

/* ───────────────────────── the structured recipe ───────────────────────── */

/**
 * The weight in grams that the text of an ingredient line gives, or null.
 *
 * Only « g » and « kg » are a weight. A volume, a count and a kitchen unit
 * (« c. à s. », « gousse », « 2 œufs ») have no weight in the text alone.
 */
export const recipeIngredientGrams = ({
  quantity,
  unit,
}: Pick<RecipeIngredient, "quantity" | "unit">): number | null => {
  if (quantity === null) {
    return null;
  }
  if (unit === "g") {
    return quantity;
  }
  return unit === "kg" ? quantity * 1000 : null;
};

/**
 * The weight of an ingredient line, or null. The stored weight in grams
 * (REM-190, REM-192) wins. A line with no stored weight, of before REM-192,
 * gives the weight of its text when the text is in « g » or « kg ».
 */
export const ingredientGrams = (
  ingredient: Pick<RecipeIngredient, "quantity" | "unit" | "grams">,
): number | null => ingredient.grams ?? recipeIngredientGrams(ingredient);

/** The ingredients of a structured recipe as the calculation reads them. */
export const nutrientIngredientsOf = (
  recipe: Pick<StructuredRecipe, "ingredients">,
): NutrientIngredient[] =>
  recipe.ingredients.map((ingredient) => ({
    foodCode: ingredient.foodCode,
    grams: ingredientGrams(ingredient),
  }));

/* ───────────────────────── text ───────────────────────── */

const NO_BREAK_SPACE = " ";

/**
 * An amount as the practitioner reads it: « 462 kcal », « 13,8 g ». Energy has
 * no decimal. A weight has one.
 */
export const formatRecipeNutrient = (
  key: RecipeNutrientKey,
  value: number,
): string => {
  const { unit } = recipeNutrientSources[key];
  const digits = unit === "kcal" ? 0 : 1;
  return `${formatNumber(value, undefined, digits)}${NO_BREAK_SPACE}${unit}`;
};

/**
 * A coverage as the practitioner reads it: « 97 % ». The percent is rounded
 * down, so that a refused coverage never reads as the threshold.
 */
export const formatCoverage = (coverage: number): string =>
  `${Math.floor(coverage * 100 + 1e-9)}${NO_BREAK_SPACE}%`;
