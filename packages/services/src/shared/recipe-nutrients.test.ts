import { describe, expect, it } from "vitest";
import {
  computeRecipeNutrients,
  coverageAccepted,
  foodNutrientValuesOf,
  formatCoverage,
  formatRecipeNutrient,
  ingredientGrams,
  measuredValue,
  nutrientIngredientsOf,
  nutrientSum,
  NUTRIENT_COVERAGE_THRESHOLD,
  recipeIngredientGrams,
  recipeNutrientKeys,
  type CiqualValues,
  type FoodNutrientValues,
  type NutrientRefusal,
  type RecipeNutrients,
} from "./recipe-nutrients";

/**
 * The values for 100 g that Ciqual 2025 publishes for four foods, typed here
 * by hand. The expected totals below are computed by hand from them.
 */
const RICE = "9100"; // Riz blanc, cru
const EGG = "22010"; // Oeuf dur
const OIL = "17701"; // Huile combinée, mélange d'huile d'olive et de graines
const SUGAR = "31017"; // Sucre roux

/** A food whose five values are measured. */
const measured = (
  energy: number,
  protein: number,
  carbohydrate: number,
  fat: number,
  fibre: number,
): FoodNutrientValues => ({
  energy: measuredValue(energy),
  protein: measuredValue(protein),
  carbohydrate: measuredValue(carbohydrate),
  fat: measuredValue(fat),
  fibre: measuredValue(fibre),
});

const values: CiqualValues = new Map([
  [RICE, measured(350, 7.02, 77.5, 0.79, 1.53)],
  [EGG, measured(134, 13.5, 0.52, 8.62, 0)],
  [OIL, measured(900, 0, 0, 100, 0)],
  [SUGAR, measured(393, 0.12, 98.1, 0, 0)],
]);

/** The four foods, and one more food under the code « 1 ». */
const withFood = (food: FoodNutrientValues): CiqualValues =>
  new Map([...values, ["1", food]]);

const riceBowl = [
  { foodCode: RICE, grams: 200 },
  { foodCode: EGG, grams: 100 },
  { foodCode: OIL, grams: 10 },
];

const expectAmount = (
  result: RecipeNutrients,
  key: (typeof recipeNutrientKeys)[number],
  recipe: number,
  portion: number,
) => {
  const value = result[key];
  expect(value.ok).toBe(true);
  if (value.ok) {
    expect(value.recipe).toBeCloseTo(recipe, 6);
    expect(value.portion).toBeCloseTo(portion, 6);
  }
};

const expectRefused = (result: RecipeNutrients, reason: NutrientRefusal) => {
  for (const key of recipeNutrientKeys) {
    expect(result[key]).toMatchObject({ ok: false, reason });
  }
};

describe("computeRecipeNutrients", () => {
  it("gives the hand total of a rice bowl for two portions", () => {
    const result = computeRecipeNutrients({
      ingredients: riceBowl,
      values,
      portions: 2,
    });
    // 200 g rice + 100 g egg + 10 g oil.
    // Energy: 700 + 134 + 90 = 924 kcal.
    expectAmount(result, "energy", 924, 462);
    // Protein: 14.04 + 13.5 + 0 = 27.54 g.
    expectAmount(result, "protein", 27.54, 13.77);
    // Carbohydrate: 155 + 0.52 + 0 = 155.52 g.
    expectAmount(result, "carbohydrate", 155.52, 77.76);
    // Fat: 1.58 + 8.62 + 10 = 20.2 g.
    expectAmount(result, "fat", 20.2, 10.1);
    // Fibre: 3.06 + 0 + 0 = 3.06 g.
    expectAmount(result, "fibre", 3.06, 1.53);
    for (const key of recipeNutrientKeys) {
      expect(result[key]).toMatchObject({
        coverage: 1,
        traces: false,
        lessThan: false,
      });
    }
  });

  it("gives the hand total of one food for three portions", () => {
    const result = computeRecipeNutrients({
      ingredients: [{ foodCode: SUGAR, grams: 150 }],
      values,
      portions: 3,
    });
    expectAmount(result, "energy", 589.5, 196.5);
    expectAmount(result, "protein", 0.18, 0.06);
    expectAmount(result, "carbohydrate", 147.15, 49.05);
    expectAmount(result, "fat", 0, 0);
    expectAmount(result, "fibre", 0, 0);
  });

  it("adds two lines of the same food", () => {
    const result = computeRecipeNutrients({
      ingredients: [
        { foodCode: RICE, grams: 60 },
        { foodCode: RICE, grams: 40 },
      ],
      values,
      portions: 1,
    });
    expectAmount(result, "energy", 350, 350);
    expectAmount(result, "protein", 7.02, 7.02);
  });

  it("counts traces as 0, covered and flagged", () => {
    const result = computeRecipeNutrients({
      ingredients: [...riceBowl, { foodCode: "1", grams: 100 }],
      values: withFood({
        ...measured(50, 1, 2, 3, 4),
        fat: { state: "traces" },
      }),
      portions: 2,
    });
    expectAmount(result, "fat", 20.2, 10.1);
    expect(result.fat).toMatchObject({ coverage: 1, traces: true });
    expect(result.protein).toMatchObject({ traces: false });
  });

  it("counts « < x » as half of x, covered and flagged", () => {
    const result = computeRecipeNutrients({
      ingredients: [...riceBowl, { foodCode: "1", grams: 100 }],
      values: withFood({
        ...measured(50, 1, 2, 3, 4),
        fat: { state: "less_than", limit: 0.5 },
      }),
      portions: 1,
    });
    // 20.2 g + 100 g × 0.25 g / 100 g.
    expectAmount(result, "fat", 20.45, 20.45);
    expect(result.fat).toMatchObject({ coverage: 1, lessThan: true });
  });

  it("never counts a missing value as 0: it lowers the coverage", () => {
    // 5 g of a food with no fibre value, and with the energy key absent.
    const result = computeRecipeNutrients({
      ingredients: [...riceBowl, { foodCode: "1", grams: 5 }],
      values: withFood({
        protein: measuredValue(10),
        carbohydrate: measuredValue(20),
        fat: measuredValue(5),
        fibre: { state: "missing" },
      }),
      portions: 1,
    });
    // 310 g of 315 g covered: 98.4 %, above the threshold.
    expectAmount(result, "energy", 924, 924);
    expectAmount(result, "fibre", 3.06, 3.06);
    expect(result.energy.coverage).toBeCloseTo(310 / 315, 6);
    expect(result.fibre.coverage).toBeCloseTo(310 / 315, 6);
    // The components with a value keep their whole total.
    expectAmount(result, "protein", 28.04, 28.04);
    expect(result.protein.coverage).toBe(1);
  });

  it("refuses a total whose coverage is below the threshold", () => {
    const result = computeRecipeNutrients({
      ingredients: [...riceBowl, { foodCode: null, grams: 90 }],
      values,
      portions: 2,
    });
    // 310 g of 400 g covered: 77.5 %.
    expectRefused(result, "coverage_below_threshold");
    expect(result.energy.coverage).toBeCloseTo(0.775, 6);
  });

  it("does not cover an ingredient with no CIQUAL code or an unknown code", () => {
    for (const foodCode of [null, "99999"]) {
      const result = computeRecipeNutrients({
        ingredients: [...riceBowl, { foodCode, grams: 5 }],
        values,
        portions: 2,
      });
      expectAmount(result, "energy", 924, 462);
      expect(result.energy.coverage).toBeCloseTo(310 / 315, 6);
    }
  });

  it("accepts a total at the threshold and refuses one just below it", () => {
    const at = computeRecipeNutrients({
      ingredients: [
        { foodCode: SUGAR, grams: 95 },
        { foodCode: null, grams: 5 },
      ],
      values,
      portions: 1,
    });
    expect(at.energy).toMatchObject({ ok: true, coverage: 0.95 });

    const below = computeRecipeNutrients({
      ingredients: [
        { foodCode: SUGAR, grams: 94 },
        { foodCode: null, grams: 6 },
      ],
      values,
      portions: 1,
    });
    expect(below.energy).toMatchObject({
      ok: false,
      reason: "coverage_below_threshold",
    });
  });

  it("computes nothing when one ingredient has no grams", () => {
    expectRefused(
      computeRecipeNutrients({
        ingredients: [...riceBowl, { foodCode: SUGAR, grams: null }],
        values,
        portions: 2,
      }),
      "weight_unknown",
    );
  });

  it("computes nothing when a weight is zero, negative or not a number", () => {
    for (const grams of [0, -20, Number.NaN, Number.POSITIVE_INFINITY]) {
      expectRefused(
        computeRecipeNutrients({
          ingredients: [...riceBowl, { foodCode: SUGAR, grams }],
          values,
          portions: 2,
        }),
        "weight_unknown",
      );
    }
  });

  it("computes nothing for a recipe with no ingredient", () => {
    expectRefused(
      computeRecipeNutrients({ ingredients: [], values, portions: 2 }),
      "no_input",
    );
  });

  it("computes nothing when the number of portions is not valid", () => {
    for (const portions of [0, -1, Number.NaN]) {
      expectRefused(
        computeRecipeNutrients({ ingredients: riceBowl, values, portions }),
        "no_input",
      );
    }
  });
});

describe("nutrientSum and coverageAccepted", () => {
  it("gives the sum, the coverage and the flags of one component", () => {
    const sum = nutrientSum(
      "fat",
      [
        { foodCode: RICE, grams: 100 },
        { foodCode: null, grams: 100 },
      ],
      values,
    );
    expect(sum?.total).toBeCloseTo(0.79, 6);
    expect(sum).toMatchObject({
      coverage: 0.5,
      traces: false,
      lessThan: false,
    });
  });

  it("compares the coverage with the threshold of 95 %", () => {
    expect(NUTRIENT_COVERAGE_THRESHOLD).toBe(0.95);
    expect(coverageAccepted({ coverage: 0.95 })).toBe(true);
    expect(coverageAccepted({ coverage: 0.949 })).toBe(false);
    expect(coverageAccepted({ coverage: 0.5 }, 0.5)).toBe(true);
  });
});

describe("foodNutrientValuesOf", () => {
  it("reads the five components from the CIQUAL rows of a food", () => {
    expect(
      foodNutrientValuesOf([
        { componentCode: "328", value: 350, marker: "exact" },
        { componentCode: "25000", value: 7.02, marker: "exact" },
        { componentCode: "31000", value: 77.5, marker: "exact" },
        { componentCode: "40000", value: 0.79, marker: "exact" },
        { componentCode: "34100", value: 1.53, marker: "exact" },
        // A component that the calculation does not read.
        { componentCode: "10120", value: 25, marker: "exact" },
      ]),
    ).toEqual(measured(350, 7.02, 77.5, 0.79, 1.53));
  });

  it("keeps the state of traces, of an upper limit and of a missing value", () => {
    const result = foodNutrientValuesOf([
      { componentCode: "31000", value: 0, marker: "traces" },
      { componentCode: "40000", value: 0.5, marker: "less_than" },
      { componentCode: "34100", value: null, marker: "not_determined" },
    ]);
    expect(result.carbohydrate).toEqual({ state: "traces" });
    expect(result.fat).toEqual({ state: "less_than", limit: 0.5 });
    expect(result.fibre).toEqual({ state: "missing" });
  });

  it("gives a missing value for a component with no row", () => {
    const result = foodNutrientValuesOf([]);
    for (const key of recipeNutrientKeys) {
      expect(result[key]).toEqual({ state: "missing" });
    }
  });

  it("gives a missing value for a row with no usable number", () => {
    const result = foodNutrientValuesOf([
      { componentCode: "40000", value: null, marker: "exact" },
      { componentCode: "34100", value: null, marker: "less_than" },
    ]);
    expect(result.fat).toEqual({ state: "missing" });
    expect(result.fibre).toEqual({ state: "missing" });
  });

  it("takes the second code when the first has a missing value", () => {
    const result = foodNutrientValuesOf([
      { componentCode: "328", value: null, marker: "not_determined" },
      { componentCode: "333", value: 120, marker: "exact" },
      { componentCode: "25003", value: 9.1, marker: "exact" },
    ]);
    expect(result.energy).toEqual(measuredValue(120));
    expect(result.protein).toEqual(measuredValue(9.1));
  });

  it("prefers the first code when the two have a value", () => {
    const result = foodNutrientValuesOf([
      { componentCode: "25003", value: 9.1, marker: "exact" },
      { componentCode: "25000", value: 8.7, marker: "exact" },
    ]);
    expect(result.protein).toEqual(measuredValue(8.7));
  });
});

describe("recipeIngredientGrams", () => {
  it("reads grams and kilograms", () => {
    expect(recipeIngredientGrams({ quantity: 200, unit: "g" })).toBe(200);
    expect(recipeIngredientGrams({ quantity: 1.5, unit: "kg" })).toBe(1500);
  });

  it("gives no weight for a volume, a kitchen unit, a count and no quantity", () => {
    expect(recipeIngredientGrams({ quantity: 20, unit: "cl" })).toBeNull();
    expect(recipeIngredientGrams({ quantity: 1, unit: "tbsp" })).toBeNull();
    expect(recipeIngredientGrams({ quantity: 2, unit: null })).toBeNull();
    expect(recipeIngredientGrams({ quantity: null, unit: null })).toBeNull();
  });
});

describe("ingredientGrams", () => {
  it("gives the stored weight first", () => {
    expect(ingredientGrams({ quantity: 2, unit: null, grams: 110 })).toBe(110);
    expect(ingredientGrams({ quantity: 200, unit: "g", grams: 180 })).toBe(180);
  });

  it("reads the text of a line with no stored weight, as before", () => {
    expect(ingredientGrams({ quantity: 200, unit: "g" })).toBe(200);
    expect(ingredientGrams({ quantity: 2, unit: null })).toBeNull();
  });
});

describe("nutrientIngredientsOf", () => {
  it("gives the stored grams of a line of the structure of REM-192", () => {
    expect(
      nutrientIngredientsOf({
        ingredients: [
          {
            quantity: 2,
            unit: null,
            name: "œufs",
            note: "",
            foodCode: EGG,
            grams: 110,
          },
          { quantity: 1, unit: "tbsp", name: "huile", note: "", foodCode: OIL },
        ],
      }),
    ).toEqual([
      { foodCode: EGG, grams: 110 },
      { foodCode: OIL, grams: null },
    ]);
  });

  it("keeps the order and the code of each line", () => {
    expect(
      nutrientIngredientsOf({
        ingredients: [
          { quantity: 200, unit: "g", name: "riz", note: "", foodCode: RICE },
          { quantity: 2, unit: null, name: "œufs", note: "", foodCode: EGG },
          { quantity: null, unit: null, name: "sel", note: "", foodCode: null },
        ],
      }),
    ).toEqual([
      { foodCode: RICE, grams: 200 },
      { foodCode: EGG, grams: null },
      { foodCode: null, grams: null },
    ]);
  });
});

describe("formatRecipeNutrient", () => {
  it("writes energy with no decimal", () => {
    expect(formatRecipeNutrient("energy", 461.6)).toBe("462 kcal");
  });

  it("writes a weight with one decimal and a comma", () => {
    expect(formatRecipeNutrient("protein", 13.77)).toBe("13,8 g");
    expect(formatRecipeNutrient("fibre", 0)).toBe("0,0 g");
  });

  it("groups the thousands with a space", () => {
    expect(formatRecipeNutrient("energy", 1250)).toMatch(/^1\s250\skcal$/u);
  });
});

describe("formatCoverage", () => {
  it("writes a percent rounded down", () => {
    expect(formatCoverage(1)).toBe("100\u00a0%");
    expect(formatCoverage(0.9499)).toBe("94\u00a0%");
    expect(formatCoverage(310 / 315)).toBe("98\u00a0%");
  });
});
