import { describe, expect, it } from "vitest";

import type { MealTargets } from "../../../shared/meal-shares";
import { measuredValue } from "../../../shared/recipe-nutrients";
import { skeletonOf } from "../../../shared/recipe-skeletons";
import type { StructuredRecipe } from "../../../shared/structured-recipe";
import {
  applyWriting,
  choiceSlots,
  nextMeal,
  pickSkeleton,
  portionTargets,
  slotsCanBeFilled,
} from "./plan";

const poelee = skeletonOf("poelee_legumineuse_cereale");
const soupe = skeletonOf("soupe_repas");
if (!poelee || !soupe) {
  throw new Error("the skeletons of REM-193 are missing");
}

const marks = { favour: null, limit: null, season: false, guideline: null };

describe("nextMeal (Q1)", () => {
  it("gives the next meal that the patient takes today", () => {
    expect(nextMeal(["lunch", "dinner"], 8)).toEqual({ meal: "lunch", tomorrow: false });
    expect(nextMeal(["lunch", "dinner"], 15)).toEqual({ meal: "dinner", tomorrow: false });
    expect(nextMeal([], 15)).toEqual({ meal: "snack", tomorrow: false });
  });

  it("gives the first meal of tomorrow after the dinner", () => {
    expect(nextMeal(["lunch", "dinner"], 22)).toEqual({ meal: "lunch", tomorrow: true });
  });
});

describe("pickSkeleton (Q2)", () => {
  it("takes a skeleton that the patient never had, in the order of the data", () => {
    expect(pickSkeleton([poelee, soupe], [])?.key).toBe(poelee.key);
    expect(
      pickSkeleton([poelee, soupe], [{ skeleton: poelee.key, plannedOn: "2026-11-30" }])?.key,
    ).toBe(soupe.key);
  });

  it("takes the skeleton that the patient had least recently", () => {
    expect(
      pickSkeleton(
        [poelee, soupe],
        [
          { skeleton: poelee.key, plannedOn: "2026-11-20" },
          { skeleton: soupe.key, plannedOn: "2026-11-25" },
          { skeleton: undefined, plannedOn: "2026-11-29" },
        ],
      )?.key,
    ).toBe(poelee.key);
  });

  it("gives null with no candidate", () => {
    expect(pickSkeleton([], [])).toBeNull();
  });
});

describe("choiceSlots", () => {
  it("gives each slot the allowed foods of its role, and no other", () => {
    const allowed = [
      { code: "20532", name: "Pois chiche", marks },
      { code: "20009", name: "Poireau, cru", marks },
      { code: "99999", name: "Sans rôle", marks },
    ];
    const roles = new Map([
      ["20532", "protein" as const],
      ["20009", "vegetable" as const],
    ]);
    const slots = choiceSlots(poelee, allowed, roles);

    expect(slots.find((slot) => slot.key === "legumineuse")?.options.map((o) => o.code)).toEqual(["20532"]);
    expect(slots.find((slot) => slot.key === "legumes")?.options.map((o) => o.code)).toEqual(["20009"]);
    expect(slots.flatMap((slot) => slot.options).map((o) => o.code)).not.toContain("99999");
    // The starch and the fat have no option: the skeleton cannot be filled.
    expect(slotsCanBeFilled(slots)).toBe(false);
  });
});

describe("portionTargets (Q3)", () => {
  const values = new Map([
    ["legumineuse", { energy: measuredValue(120), protein: measuredValue(8) }],
  ]);

  it("takes the meal share of the validated values", () => {
    const table: MealTargets = {
      energy: "ok",
      protein: "ok",
      meals: [
        { meal: "lunch", active: true, orientation: "free", energyKcal: 600, proteinG: 30 },
      ],
    };
    expect(portionTargets("lunch", table, poelee, values)).toEqual({ energy: 600, protein: 30 });
  });

  it("takes the middle of the ranges with no validated value", () => {
    const table: MealTargets = {
      energy: "no_validated_target",
      protein: "no_validated_target",
      meals: [],
    };
    const slot = poelee.slots.find((entry) => entry.key === "legumineuse");
    const middle = slot ? (slot.minGrams + slot.maxGrams) / 2 : 0;
    expect(portionTargets("lunch", table, poelee, values)).toEqual({
      energy: (120 * middle) / 100,
      protein: (8 * middle) / 100,
    });
    expect(portionTargets("lunch", table, poelee, new Map())).toBeNull();
  });
});

describe("applyWriting (AC 2)", () => {
  const recipe = {
    description: "Un plat.",
    prepMinutes: null,
    cookMinutes: 10,
    portions: 1,
    meals: ["lunch"],
    seasons: [],
    ingredients: [
      { quantity: 120, unit: "g", name: "Pois chiche, appertisé, égoutté", note: "", foodCode: "20532", grams: 120 },
    ],
    steps: [
      { text: "Chauffer pois chiche.", temperatureC: null, durationMinutes: 10, technique: "saute", uses: [0] },
    ],
  } as unknown as StructuredRecipe;

  it("changes the text of the steps only, never an ingredient", () => {
    const written = applyWriting(recipe, {
      title: "Pois chiches dorés",
      steps: { e1: "Fais chauffer les pois chiches." },
    });
    expect(written?.title).toBe("Pois chiches dorés");
    expect(written?.recipe.steps[0]?.text).toBe("Fais chauffer les pois chiches.");
    expect(written?.recipe.steps[0]?.durationMinutes).toBe(10);
    expect(written?.recipe.ingredients).toEqual(recipe.ingredients);
  });

  it("gives null when a step has no text", () => {
    expect(applyWriting(recipe, { title: "Titre", steps: {} })).toBeNull();
    expect(applyWriting(recipe, { title: " ", steps: { e1: "Fais." } })).toBeNull();
  });
});
