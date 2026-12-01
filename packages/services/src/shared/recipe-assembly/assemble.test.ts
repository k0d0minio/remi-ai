import { describe, expect, it } from "vitest";
import {
  measuredValue,
  usableAmount,
  type FoodNutrientValues,
} from "../recipe-nutrients";
import { skeletonLevels, skeletons, type Skeleton } from "../recipe-skeletons";
import { structuredRecipeSchema, type RecipeLevel } from "../structured-recipe";
import {
  assembleRecipe,
  SPICE_NOTE,
  type AssemblyFood,
  type AssemblyInput,
} from "./assemble";
import { gramGrid } from "./quantities";
import { frenchList, stepText } from "./text";

/**
 * Test foods. The values for 100 g are rounded values of the CIQUAL order of
 * size. The codes are test codes, not CIQUAL codes.
 */
const food = (
  foodCode: string,
  name: string,
  energy: number,
  protein: number,
): AssemblyFood => ({
  foodCode,
  name,
  values: {
    energy: measuredValue(energy),
    protein: measuredValue(protein),
    carbohydrate: measuredValue(10),
    fat: measuredValue(5),
    fibre: measuredValue(2),
  },
});

type Foods = Record<string, AssemblyFood>;

const FOODS = {
  poelee_legumineuse_cereale: {
    legumineuse: food("T01", "pois chiches", 140, 7.6),
    cereale: food("T02", "riz complet", 135, 3),
    legumes: food("T03", "courgette", 17, 1.2),
    matiere_grasse: food("T04", "huile d'olive", 900, 0),
    aromates: food("T05", "oignon", 40, 1.2),
    herbes: food("T06", "persil", 40, 3),
    acide: food("T07", "citron", 30, 0.7),
  },
  soupe_repas: {
    legumes: food("T11", "carotte", 36, 0.8),
    proteine: food("T12", "lentilles vertes", 116, 9),
    feculent: food("T13", "pomme de terre", 80, 2),
    liquide: food("T14", "bouillon de légumes", 5, 0.3),
    matiere_grasse: food("T04", "huile d'olive", 900, 0),
    aromates: food("T05", "oignon", 40, 1.2),
    herbes: food("T06", "persil", 40, 3),
  },
  omelette_frittata: {
    oeufs: food("T21", "œufs", 140, 12.5),
    legumes: food("T22", "poivron", 30, 1),
    matiere_grasse: food("T04", "huile d'olive", 900, 0),
    fromage: food("T23", "emmental", 380, 28),
    herbes: food("T24", "ciboulette", 30, 3),
    accompagnement: food("T25", "pain complet", 245, 9),
  },
} satisfies Record<string, Foods>;

const foodsOf = (key: string): Foods =>
  (FOODS as Record<string, Foods>)[key] ?? {};

const amount = (values: FoodNutrientValues, key: "energy" | "protein") =>
  usableAmount(values[key] ?? { state: "missing" }) ?? 0;

/**
 * Targets that the ranges can reach: the energy of the middle of each range,
 * and a protein target a little below the protein of that middle.
 */
const reachableTargets = (skeleton: Skeleton, foods: Foods) => {
  let energy = 0;
  let protein = 0;
  for (const slot of skeleton.slots) {
    const chosen = foods[slot.key];
    if (chosen) {
      const middle = (slot.minGrams + slot.maxGrams) / 2;
      energy += (middle * amount(chosen.values, "energy")) / 100;
      protein += (middle * amount(chosen.values, "protein")) / 100;
    }
  }
  return { energy: Math.round(energy), protein: Math.floor(protein * 0.95) };
};

const skeletonOf = (key: string): Skeleton => {
  const found = skeletons.find((skeleton) => skeleton.key === key);
  if (!found) {
    throw new Error(`no skeleton ${key}`);
  }
  return found;
};

const inputOf = (
  key: string,
  level: RecipeLevel,
  change: Partial<AssemblyInput> = {},
): AssemblyInput => {
  const skeleton = skeletonOf(key);
  const foods = foodsOf(key);
  return {
    skeleton,
    foods,
    profile: skeleton.profiles[0] ?? "",
    level,
    targets: reachableTargets(skeleton, foods),
    ...change,
  };
};

const assembled = (input: AssemblyInput) => {
  const result = assembleRecipe(input);
  if (!result.ok) {
    throw new Error(`${result.error}: ${result.message}`);
  }
  return result.data;
};

/** The energy and protein of one portion, from the grams of the recipe. */
const portionTotals = (input: AssemblyInput) => {
  const { recipe } = assembled(input);
  let energy = 0;
  let protein = 0;
  for (const line of recipe.ingredients) {
    const chosen = Object.values(input.foods).find(
      ({ foodCode }) => foodCode === line.foodCode,
    );
    if (chosen && line.grams !== undefined) {
      energy += (line.grams * amount(chosen.values, "energy")) / 100;
      protein += (line.grams * amount(chosen.values, "protein")) / 100;
    }
  }
  return {
    energy: energy / recipe.portions,
    protein: protein / recipe.portions,
  };
};

const cases = skeletons.flatMap((skeleton) =>
  skeletonLevels(skeleton).map((level) => ({ key: skeleton.key, level })),
);

describe("assembleRecipe on the first three skeletons, at each level", () => {
  it("covers the three skeletons", () => {
    expect(new Set(cases.map(({ key }) => key))).toEqual(
      new Set(Object.keys(FOODS)),
    );
  });

  describe.each(cases)("$key at level $level", ({ key, level }) => {
    const input = inputOf(key, level);
    const skeleton = skeletonOf(key);

    it("gives the same recipe for the same input", () => {
      expect(assembleRecipe(input)).toEqual(assembleRecipe(input));
    });

    it("gives a structured recipe with its skeleton, level and equipment", () => {
      const { recipe, nutrients } = assembled(input);
      expect(structuredRecipeSchema.safeParse(recipe).success).toBe(true);
      expect(recipe.skeleton).toBe(key);
      expect(recipe.level).toBe(level);
      expect(recipe.equipment?.length).toBeGreaterThan(0);
      expect(recipe.meals).toEqual(skeleton.meals);
      expect(nutrients.energy.ok).toBe(true);
      expect(nutrients.protein.ok).toBe(true);
    });

    it("keeps each quantity in the range of its slot", () => {
      const { recipe } = assembled(input);
      for (const slot of skeleton.slots) {
        const line = recipe.ingredients.find(
          ({ foodCode }) => foodCode === input.foods[slot.key]?.foodCode,
        );
        expect(line?.grams).toBeGreaterThanOrEqual(slot.minGrams);
        expect(line?.grams).toBeLessThanOrEqual(slot.maxGrams);
        expect(gramGrid(slot)).toContain(line?.grams);
      }
    });

    it("keeps the ratios of the skeleton", () => {
      const { recipe } = assembled(input);
      const gramsOf = (slot: string) =>
        recipe.ingredients.find(
          ({ foodCode }) => foodCode === input.foods[slot]?.foodCode,
        )?.grams ?? 0;
      for (const ratio of skeleton.ratios) {
        const value = gramsOf(ratio.slot) / gramsOf(ratio.per);
        expect(value).toBeGreaterThanOrEqual(ratio.min);
        expect(value).toBeLessThanOrEqual(ratio.max);
      }
    });

    it("reaches the protein target and comes within 10 % of the energy target", () => {
      const totals = portionTotals(input);
      expect(totals.protein).toBeGreaterThanOrEqual(input.targets.protein);
      expect(
        Math.abs(totals.energy - input.targets.energy) / input.targets.energy,
      ).toBeLessThanOrEqual(0.1);
    });

    it("names each ingredient in a step, and no absent ingredient", () => {
      const { recipe } = assembled(input);
      const used = new Set(recipe.steps.flatMap(({ uses }) => uses ?? []));
      recipe.ingredients.forEach((line, place) => {
        expect(used.has(place)).toBe(true);
        expect(
          recipe.steps.some(
            ({ text, uses }) =>
              (uses ?? []).includes(place) && text.includes(line.name),
          ),
        ).toBe(true);
      });
      for (const step of recipe.steps) {
        expect(step.text).not.toMatch(/[{}]/);
        expect(step.text).not.toContain("du profil");
        for (const place of step.uses ?? []) {
          expect(place).toBeLessThan(recipe.ingredients.length);
        }
      }
    });

    it("works with only the required slots", () => {
      const required = Object.fromEntries(
        skeleton.slots
          .filter((slot) => slot.required)
          .map((slot) => [slot.key, input.foods[slot.key] as AssemblyFood]),
      );
      const { recipe } = assembled({ ...input, foods: required });
      const used = new Set(recipe.steps.flatMap(({ uses }) => uses ?? []));
      recipe.ingredients.forEach((_line, place) => {
        expect(used.has(place)).toBe(true);
      });
      for (const step of recipe.steps) {
        expect(step.text).not.toMatch(/[{}]/);
        expect(step.text).not.toMatch(/\b(?:avec|sur|dans|et)\s*[.,]/);
      }
    });
  });
});

describe("assembleRecipe: the quantities", () => {
  it("takes the top of each range when the targets are out of reach", () => {
    const input = inputOf("poelee_legumineuse_cereale", 1, {
      targets: { energy: 5000, protein: 200 },
    });
    const { recipe } = assembled(input);
    const skeleton = skeletonOf("poelee_legumineuse_cereale");
    for (const slot of skeleton.slots) {
      const line = recipe.ingredients.find(
        ({ foodCode }) => foodCode === input.foods[slot.key]?.foodCode,
      );
      expect(line?.grams).toBe(slot.maxGrams);
    }
  });

  it("takes the bottom of each range when the targets are below it", () => {
    const input = inputOf("omelette_frittata", 2, {
      targets: { energy: 10, protein: 1 },
    });
    const { recipe } = assembled(input);
    const skeleton = skeletonOf("omelette_frittata");
    for (const slot of skeleton.slots) {
      const line = recipe.ingredients.find(
        ({ foodCode }) => foodCode === input.foods[slot.key]?.foodCode,
      );
      expect(line?.grams).toBe(slot.minGrams);
    }
  });

  it("multiplies the grams by the number of portions (Q4)", () => {
    const one = assembled(inputOf("soupe_repas", 1));
    const two = assembled(inputOf("soupe_repas", 1, { portions: 2 }));
    expect(two.recipe.portions).toBe(2);
    expect(two.recipe.ingredients.map(({ grams }) => grams)).toEqual(
      one.recipe.ingredients.map(({ grams }) =>
        grams === undefined ? undefined : grams * 2,
      ),
    );
    const energyOne = one.nutrients.energy;
    const energyTwo = two.nutrients.energy;
    expect(energyOne.ok && energyTwo.ok).toBe(true);
    if (energyOne.ok && energyTwo.ok) {
      expect(energyTwo.portion).toBeCloseTo(energyOne.portion);
    }
  });

  it("writes each slot in grams with its CIQUAL code", () => {
    const { recipe } = assembled(inputOf("poelee_legumineuse_cereale", 2));
    const weighed = recipe.ingredients.filter(
      ({ note }) => note !== SPICE_NOTE,
    );
    expect(weighed).toHaveLength(7);
    for (const line of weighed) {
      expect(line.unit).toBe("g");
      expect(line.quantity).toBe(line.grams);
    }
  });
});

describe("assembleRecipe: the steps", () => {
  it("takes the highest level below the level asked (Q1)", () => {
    const { recipe } = assembled(inputOf("soupe_repas", 3));
    expect(recipe.level).toBe(2);
  });

  it("adds the spices of the profile with no quantity, named in the step (Q2)", () => {
    const { recipe } = assembled(
      inputOf("soupe_repas", 1, { profile: "belge_quotidien" }),
    );
    const spices = recipe.ingredients.filter(
      ({ note }) => note === SPICE_NOTE,
    );
    expect(spices.map(({ name }) => name)).toEqual([
      "noix de muscade",
      "poivre",
    ]);
    for (const spice of spices) {
      expect(spice.quantity).toBeNull();
      expect(spice.unit).toBeNull();
      expect(spice.grams).toBeUndefined();
    }
    // The CIQUAL code of each spice (REM-243).
    expect(spices.map(({ foodCode }) => foodCode)).toEqual(["11048", "11015"]);
    expect(recipe.steps.map(({ text }) => text)).toContain(
      "Ajouter persil et les épices (noix de muscade et poivre), goûter et servir.",
    );
  });

  it("writes a code on each line, for each profile of each skeleton (REM-243)", () => {
    for (const key of Object.keys(FOODS)) {
      for (const profile of skeletonOf(key).profiles) {
        for (const level of skeletonLevels(skeletonOf(key))) {
          const { recipe } = assembled(inputOf(key, level, { profile }));
          expect(
            recipe.ingredients.filter(({ foodCode }) => foodCode === null),
          ).toEqual([]);
        }
      }
    }
  });

  it("adds no spice line when the steps never name the profile spices", () => {
    const { recipe } = assembled(inputOf("omelette_frittata", 1));
    expect(recipe.ingredients.some(({ note }) => note === SPICE_NOTE)).toBe(
      false,
    );
  });

  it("removes the mention of an empty optional slot (Q3)", () => {
    const foods: Foods = { ...FOODS.poelee_legumineuse_cereale };
    delete foods.aromates;
    delete foods.acide;
    delete foods.herbes;
    const { recipe } = assembled(
      inputOf("poelee_legumineuse_cereale", 1, { foods }),
    );
    expect(recipe.steps.map(({ text }) => text)).toEqual([
      "Rincer et égoutter pois chiches en conserve.",
      "Chauffer huile d'olive dans une grande poêle. Ajouter courgette surgelés, puis cuire en remuant.",
      "Ajouter pois chiches, riz complet précuite et les épices (paprika doux et poivre). Chauffer en remuant.",
    ]);
  });

  it("removes a clause whose list is empty", () => {
    const foods: Foods = { ...FOODS.omelette_frittata };
    delete foods.fromage;
    const { recipe } = assembled(inputOf("omelette_frittata", 2, { foods }));
    expect(recipe.steps[2]?.text).toBe(
      "Verser œufs, cuire à feu moyen jusqu'à ce que le dessus soit presque pris, puis plier l'omelette.",
    );
  });

  it("gives the times of the steps: cooking with equipment, preparation without", () => {
    const { recipe } = assembled(inputOf("omelette_frittata", 3));
    expect(recipe.cookMinutes).toBe(7 + 12);
    expect(recipe.prepMinutes).toBe(10 + 6);
    expect(recipe.equipment).toEqual(["oven", "hob"]);
    expect(recipe.steps[3]?.temperatureC).toBe(180);
  });
});

const refusal = (input: AssemblyInput): string | null => {
  const result = assembleRecipe(input);
  return result.ok ? null : result.error;
};

describe("assembleRecipe: the refusals", () => {
  it("refuses a skeleton with an integrity problem", () => {
    const skeleton = skeletonOf("soupe_repas");
    const broken: Skeleton = {
      ...skeleton,
      slots: skeleton.slots.map((slot) =>
        slot.key === "legumes" ? { ...slot, minGrams: 400 } : slot,
      ),
    };
    expect(refusal(inputOf("soupe_repas", 1, { skeleton: broken }))).toBe(
      "skeleton_unsound",
    );
  });

  it("refuses a food for a slot that the skeleton does not have", () => {
    const foods: Foods = {
      ...FOODS.soupe_repas,
      sauce: food("T99", "sauce", 100, 1),
    };
    expect(refusal(inputOf("soupe_repas", 1, { foods }))).toBe("unknown_slot");
  });

  it("refuses a required slot with no food", () => {
    const foods: Foods = { ...FOODS.soupe_repas };
    delete foods.proteine;
    expect(refusal(inputOf("soupe_repas", 1, { foods }))).toBe(
      "missing_required_slot",
    );
  });

  it("refuses a profile that the skeleton does not accept", () => {
    expect(refusal(inputOf("soupe_repas", 1, { profile: "mexique_doux" }))).toBe(
      "profile_not_permitted",
    );
  });

  it("refuses a level below the lowest variant", () => {
    const skeleton = skeletonOf("poelee_legumineuse_cereale");
    const notForBeginners: Skeleton = {
      ...skeleton,
      notForBeginners: true,
      variants: skeleton.variants.filter(({ level }) => level !== 1),
    };
    const input = inputOf("poelee_legumineuse_cereale", 1, {
      skeleton: notForBeginners,
    });
    expect(refusal(input)).toBe("level_not_permitted");
  });

  it("refuses a number of portions that is not valid", () => {
    expect(refusal(inputOf("soupe_repas", 1, { portions: 0 }))).toBe(
      "invalid_portions",
    );
  });

  it("refuses a target that is not above 0", () => {
    const targets = { energy: 0, protein: 20 };
    expect(refusal(inputOf("soupe_repas", 1, { targets }))).toBe(
      "invalid_targets",
    );
  });

  it("refuses a recipe that the schema refuses", () => {
    const foods: Foods = {
      ...FOODS.soupe_repas,
      legumes: food("T11", "x".repeat(130), 36, 0.8),
    };
    expect(refusal(inputOf("soupe_repas", 1, { foods }))).toBe(
      "invalid_recipe",
    );
  });
});

describe("stepText", () => {
  const names = new Map([
    ["oeufs", "œufs"],
    ["legumes", "poivron"],
  ]);

  it("drops a sentence that names only empty slots", () => {
    expect(
      stepText({
        text: "Couper {legumes} en dés. Émincer {aromates}.",
        names,
        spices: [],
      }).text,
    ).toBe("Couper poivron en dés.");
  });

  it("drops a step that names only empty slots", () => {
    expect(
      stepText({ text: "Servir avec {fromage}.", names, spices: [] }).text,
    ).toBeNull();
  });

  it("keeps a step that never named a slot", () => {
    expect(
      stepText({ text: "Porter à ébullition.", names, spices: [] }).text,
    ).toBe("Porter à ébullition.");
  });

  it("drops an empty list with its preposition", () => {
    expect(
      stepText({ text: "Battre {oeufs} avec {herbes}.", names, spices: [] })
        .text,
    ).toBe("Battre œufs.");
  });

  it("writes a French list", () => {
    expect(frenchList(["a"])).toBe("a");
    expect(frenchList(["a", "b"])).toBe("a et b");
    expect(frenchList(["a", "b", "c"])).toBe("a, b et c");
  });
});
