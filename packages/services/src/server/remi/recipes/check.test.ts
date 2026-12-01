import { describe, expect, it } from "vitest";
import {
  recipeCheckSchema,
  type AllowedFoods,
  type RecipeRefusal,
  type ResolvedProtocol,
} from "@remi/agent";

import {
  lexiconIdOfFoodName,
  lexiconTagsOf,
  type GateFood,
  type PatientSafetyData,
} from "../../../ai/compatibility";
import {
  measuredValue,
  type CiqualValues,
} from "../../../shared/recipe-nutrients";
import type { StructuredRecipe } from "../../../shared/structured-recipe";
import { resolveProtocol } from "../protocol/resolve";
import {
  checkGeneratedRecipes,
  RECIPE_CHECKS,
  recipeCheckChecks,
  type GeneratedRecipe,
  type RecipeCheckInput,
} from "./check";

const DAY = "2026-12-01";

/** A food record that a person confirmed, with the tags of its lexicon row. */
const record = (code: string, name: string): GateFood => {
  const lexiconId = lexiconIdOfFoodName(name);
  return {
    code,
    name,
    status: "confirmed",
    cookable: true,
    contains: (lexiconId ? lexiconTagsOf(lexiconId)?.contains : null) ?? [],
    mayContain: [],
    lexiconId,
  };
};

const FOODS: readonly [code: string, name: string, kcal: number, protein: number][] = [
  ["100", "pois chiches", 120, 7],
  ["200", "riz", 130, 2.5],
  ["300", "courgette", 17, 1.2],
  ["400", "huile d'olive", 900, 0],
  ["500", "oignon", 40, 1],
  ["600", "poulet", 120, 23],
  ["700", "brie", 330, 20],
];

const foods = new Map(FOODS.map(([code, name]) => [code, record(code, name)]));

const values: CiqualValues = new Map(
  FOODS.map(([code, , kcal, protein]) => [
    code,
    { energy: measuredValue(kcal), protein: measuredValue(protein) },
  ]),
);

const allowedOf = (codes: readonly string[]): AllowedFoods => ({
  date: DAY,
  status: "listed",
  blockers: [],
  allowed: FOODS.filter(([code]) => codes.includes(code)).map(([code, name]) => ({
    code,
    name,
    marks: { favour: null, limit: null, season: true, guideline: null },
  })),
  removed: [],
});

const noExclusion: PatientSafetyData = {
  allergens: [],
  noKnownAllergies: true,
  noKnownIntolerances: true,
  celiacDisease: false,
  diet: "omnivore",
  evictions: [],
};

const baseProtocol = resolveProtocol({
  date: DAY,
  validated: null,
  safety: noExclusion,
  dietNote: null,
});

type ProtocolChange = {
  energyKcal?: number | null;
  proteinGrams?: number | null;
  flags?: string[];
  cookingLevel?: string | null;
  equipment?: string[];
};

/** The energy of the base recipe for one portion is 453 kcal, its protein 14,75 g. */
const protocolOf = (change: ProtocolChange = {}): ResolvedProtocol => ({
  ...baseProtocol,
  safety: {
    ...baseProtocol.safety,
    riskProfile: {
      ...baseProtocol.safety.riskProfile,
      flags: change.flags ?? [],
    },
  },
  parameters: {
    ...baseProtocol.parameters,
    energyKcal: change.energyKcal === undefined ? 453 : change.energyKcal,
    proteinGrams: change.proteinGrams === undefined ? 14 : change.proteinGrams,
  },
  preferences: {
    ...baseProtocol.preferences,
    cookingLevel: change.cookingLevel ?? null,
    equipment: change.equipment ?? [],
  },
});

const ingredient = (
  code: string,
  grams: number,
): StructuredRecipe["ingredients"][number] => ({
  quantity: grams,
  unit: "g",
  name: FOODS.find(([entry]) => entry === code)?.[1] ?? "",
  note: "",
  foodCode: code,
  grams,
});

/** A recipe of the skeleton « poêlée » at level 1, for one portion. */
const baseRecipe = (): GeneratedRecipe => ({
  title: "Riz aux pois chiches et à la courgette",
  slots: ["legumineuse", "cereale", "legumes", "matiere_grasse", "aromates"],
  recipe: {
    description: "Un plat simple et complet.",
    prepMinutes: 5,
    cookMinutes: 18,
    portions: 1,
    meals: ["lunch"],
    seasons: [],
    ingredients: [
      ingredient("100", 120),
      ingredient("200", 150),
      ingredient("300", 200),
      ingredient("400", 8),
      ingredient("500", 20),
    ],
    steps: [
      {
        text: "Rincer et égoutter les pois chiches.",
        temperatureC: null,
        durationMinutes: null,
        technique: "rinse",
        uses: [0],
      },
      {
        text: "Cuire le riz 10 min.",
        temperatureC: null,
        durationMinutes: 10,
        technique: "boil",
        uses: [1],
      },
      {
        text: "Chauffer l'huile d'olive dans une poêle. Ajouter la courgette et l'oignon, puis cuire 8 min.",
        temperatureC: null,
        durationMinutes: 8,
        technique: "heat_ready",
        uses: [2, 3, 4],
      },
      {
        text: "Mélanger tout et servir.",
        temperatureC: null,
        durationMinutes: null,
        technique: "assemble",
        uses: [0, 1, 2, 3, 4],
      },
    ],
    skeleton: "poelee_legumineuse_cereale",
    level: 1,
    equipment: ["hob"],
  },
});

const ALL_CODES = FOODS.map(([code]) => code);

const inputOf = (
  recipes: GeneratedRecipe[] = [baseRecipe()],
  change: Partial<Omit<RecipeCheckInput, "protocol">> & {
    protocol?: ProtocolChange;
  } = {},
): RecipeCheckInput => ({
  date: DAY,
  safety: change.safety ?? noExclusion,
  allowed: change.allowed ?? allowedOf(ALL_CODES),
  foods: change.foods ?? foods,
  values: change.values ?? values,
  recipes,
  protocol: protocolOf(change.protocol),
});

/** The base recipe with a change to its structure. */
const changed = (
  change: (generated: GeneratedRecipe) => void,
): GeneratedRecipe => {
  const generated = baseRecipe();
  change(generated);
  return generated;
};

const stepOf = (generated: GeneratedRecipe, index: number) => {
  const found = generated.recipe.steps[index];
  if (!found) {
    throw new Error(`no step ${index}`);
  }
  return found;
};

const ingredientOf = (generated: GeneratedRecipe, index: number) => {
  const found = generated.recipe.ingredients[index];
  if (!found) {
    throw new Error(`no ingredient ${index}`);
  }
  return found;
};

const reasonsOf = (input: RecipeCheckInput): RecipeRefusal[] =>
  checkGeneratedRecipes(input).recipes[0]?.reasons ?? [];

const reason = (
  check: RecipeRefusal["check"],
  code: RecipeRefusal["code"],
  place: RecipeRefusal["place"],
  index: number | null = null,
): RecipeRefusal => ({ check, code, place, index });

describe("checkGeneratedRecipes", () => {
  it("accepts a day whose recipes pass each check", () => {
    const result = checkGeneratedRecipes(inputOf());

    expect(result.recipes[0]).toEqual({ status: "accepted", reasons: [] });
    expect(result.day).toEqual({ status: "accepted", reasons: [] });
    expect(result.status).toBe("accepted");
    expect(recipeCheckSchema.parse(result)).toEqual(result);
  });

  describe("the spices of the profile (REM-243)", () => {
    const SPICES = [
      ["11049", "paprika doux"],
      ["11015", "poivre"],
    ] as const;
    const spiceFoods = new Map([
      ...foods,
      ...SPICES.map(([code, name]) => [code, record(code, name)] as const),
    ]);
    const allowedWith = (codes: readonly string[]): AllowedFoods => {
      const base = allowedOf(ALL_CODES);
      return {
        ...base,
        allowed: [
          ...base.allowed,
          ...SPICES.filter(([code]) => codes.includes(code)).map(
            ([code, name]) => ({
              code,
              name,
              marks: { favour: null, limit: null, season: true, guideline: null },
            }),
          ),
        ],
      };
    };
    const withSpices = (): GeneratedRecipe =>
      changed((generated) => {
        for (const [code, name] of SPICES) {
          generated.recipe.ingredients.push({
            quantity: null,
            unit: null,
            name,
            note: "selon le goût",
            foodCode: code,
          });
          generated.slots = [...generated.slots, null];
        }
        const last = stepOf(generated, 3);
        last.text = "Ajouter le paprika doux et le poivre, mélanger et servir.";
        last.uses = [0, 1, 2, 3, 4, 5, 6];
      });

    it("accepts a recipe whose spices are confirmed and allowed", () => {
      const input = inputOf([withSpices()], {
        foods: spiceFoods,
        allowed: allowedWith(["11049", "11015"]),
      });

      expect(checkGeneratedRecipes(input).recipes[0]).toEqual({
        status: "accepted",
        reasons: [],
      });
    });

    it("refuses the same recipe when a spice is not allowed", () => {
      const input = inputOf([withSpices()], {
        foods: spiceFoods,
        allowed: allowedWith(["11049"]),
      });

      expect(reasonsOf(input)).toContainEqual(
        reason("ingredients-allowed", "not-allowed", "ingredient", 6),
      );
    });
  });

  it("refuses a food that is not in the list of the day", () => {
    const input = inputOf(undefined, {
      allowed: allowedOf(ALL_CODES.filter((code) => code !== "300")),
    });

    expect(reasonsOf(input)).toContainEqual(
      reason("ingredients-allowed", "not-allowed", "ingredient", 2),
    );
    expect(checkGeneratedRecipes(input).status).toBe("refused");
  });

  it("refuses each ingredient when the day has no list", () => {
    const input = inputOf(undefined, {
      allowed: { ...allowedOf([]), status: "no-list" },
    });

    expect(reasonsOf(input)).toContainEqual(
      reason("ingredients-allowed", "no-allowed-list", "recipe"),
    );
  });

  it("refuses a step that names a food that is not an ingredient", () => {
    const recipe = changed((generated) => {
      stepOf(generated, 3).text = "Ajouter le jambon, mélanger et servir.";
    });

    expect(reasonsOf(inputOf([recipe]))).toContainEqual(
      reason("text-names-listed-foods", "food-not-listed", "step", 3),
    );
  });

  it("refuses a title that names a food that is not an ingredient", () => {
    const recipe = changed((generated) => {
      generated.title = "Riz au poulet";
    });

    expect(reasonsOf(inputOf([recipe]))).toContainEqual(
      reason("text-names-listed-foods", "food-not-listed", "title"),
    );
  });

  it("refuses a number of the text that the recipe does not hold", () => {
    const recipe = changed((generated) => {
      stepOf(generated, 1).text = "Cuire le riz 15 min.";
    });

    expect(reasonsOf(inputOf([recipe]))).toEqual([
      reason("text-numbers-match", "number-mismatch", "step", 1),
    ]);
  });

  it("accepts a range of minutes that holds the duration of the step", () => {
    const recipe = changed((generated) => {
      stepOf(generated, 1).text = "Cuire le riz 9 à 11 min.";
    });

    expect(reasonsOf(inputOf([recipe]))).toEqual([]);
  });

  it("refuses an ingredient that no step uses", () => {
    const recipe = changed((generated) => {
      stepOf(generated, 2).uses = [2, 3];
      stepOf(generated, 3).uses = [0, 1, 2, 3];
    });

    expect(reasonsOf(inputOf([recipe]))).toEqual([
      reason("ingredients-used", "ingredient-unused", "ingredient", 4),
    ]);
  });

  it("refuses grams out of the range of the slot, and a broken ratio", () => {
    const recipe = changed((generated) => {
      generated.recipe.ingredients[2] = ingredient("300", 400);
    });

    const reasons = reasonsOf(inputOf([recipe]));

    expect(reasons).toContainEqual(
      reason("quantities-in-ranges", "grams-out-of-range", "ingredient", 2),
    );
    expect(reasons).toContainEqual(
      reason("quantities-in-ranges", "ratio-out-of-range", "recipe"),
    );
  });

  it("refuses a recipe with no skeleton", () => {
    const recipe = changed((generated) => {
      delete generated.recipe.skeleton;
    });

    expect(reasonsOf(inputOf([recipe]))).toContainEqual(
      reason("quantities-in-ranges", "no-skeleton", "recipe"),
    );
  });

  it("refuses a missing required slot", () => {
    const recipe = changed((generated) => {
      generated.slots = ["legumineuse", null, "legumes", "matiere_grasse", "aromates"];
    });

    expect(reasonsOf(inputOf([recipe]))).toContainEqual(
      reason("quantities-in-ranges", "required-slot-missing", "recipe"),
    );
  });

  it("refuses a heating step with no duration", () => {
    const recipe = changed((generated) => {
      stepOf(generated, 1).durationMinutes = null;
      stepOf(generated, 1).text = "Cuire le riz.";
    });

    expect(reasonsOf(inputOf([recipe]))).toEqual([
      reason("cooking-steps-complete", "duration-missing", "step", 1),
    ]);
  });

  it("refuses an oven step with no temperature", () => {
    const recipe = changed((generated) => {
      stepOf(generated, 2).technique = "bake_tray";
    });
    const input = inputOf([recipe], {
      protocol: { equipment: ["hob", "oven"] },
    });

    expect(reasonsOf(input)).toEqual([
      reason("cooking-steps-complete", "oven-temperature-missing", "step", 2),
    ]);
  });

  describe("food safety", () => {
    /** The base recipe with chicken in the pan, cooked to `core` °C. */
    const withChicken = (core: number | undefined) =>
      changed((generated) => {
        generated.recipe.ingredients.push(ingredient("600", 100));
        generated.slots = [...generated.slots, null];
        const pan = stepOf(generated, 2);
        pan.uses = [2, 3, 4, 5];
        if (core !== undefined) {
          pan.coreTemperatureC = core;
        }
        stepOf(generated, 3).uses = [0, 1, 2, 3, 4, 5];
      });

    it("refuses a chicken with no core temperature", () => {
      expect(reasonsOf(inputOf([withChicken(undefined)]))).toContainEqual(
        reason("food-safety", "core-temperature-missing", "ingredient", 5),
      );
    });

    it("refuses a chicken below the core temperature of its rule", () => {
      expect(reasonsOf(inputOf([withChicken(65)]))).toContainEqual(
        reason("food-safety", "core-temperature-low", "ingredient", 5),
      );
    });

    it("accepts a chicken at the core temperature of its rule", () => {
      const reasons = reasonsOf(inputOf([withChicken(74)]));

      expect(reasons.filter((entry) => entry.check === "food-safety")).toEqual([]);
    });

    it("refuses a food that a pregnancy excludes", () => {
      const recipe = changed((generated) => {
        generated.recipe.ingredients.push(ingredient("700", 20));
        generated.slots = [...generated.slots, null];
        stepOf(generated, 3).uses = [0, 1, 2, 3, 4, 5];
      });

      expect(
        reasonsOf(inputOf([recipe], { protocol: { flags: ["grossesse"] } })),
      ).toContainEqual(
        reason("food-safety", "pregnancy-exclusion", "ingredient", 5),
      );
      expect(
        reasonsOf(inputOf([recipe])).filter((entry) => entry.check === "food-safety"),
      ).toEqual([]);
    });

    it("refuses rice that the steps reheat twice", () => {
      const recipe = changed((generated) => {
        stepOf(generated, 3).text =
          "Réchauffer le tout, servir, puis réchauffer les restes demain.";
      });

      expect(reasonsOf(inputOf([recipe]))).toContainEqual(
        reason("food-safety", "rice-reheated-twice", "recipe"),
      );
    });
  });

  it("refuses a recipe and a technique above the level of the patient", () => {
    const recipe = changed((generated) => {
      generated.recipe.level = 2;
      stepOf(generated, 2).technique = "saute";
    });

    expect(reasonsOf(inputOf([recipe]))).toEqual([
      reason("level-fits", "level-too-high", "recipe"),
      reason("level-fits", "technique-too-hard", "step", 2),
    ]);
    expect(
      reasonsOf(inputOf([recipe], { protocol: { cookingLevel: "2" } })),
    ).toEqual([]);
  });

  it("refuses a step with no technique", () => {
    const recipe = changed((generated) => {
      delete stepOf(generated, 0).technique;
    });

    expect(reasonsOf(inputOf([recipe]))).toContainEqual(
      reason("level-fits", "technique-missing", "step", 0),
    );
  });

  it("gives the hob only to a patient with no equipment", () => {
    const recipe = changed((generated) => {
      generated.recipe.equipment = ["hob", "microwave"];
      stepOf(generated, 1).technique = "microwave";
    });

    expect(reasonsOf(inputOf([recipe]))).toEqual([
      reason("equipment-fits", "equipment-missing", "recipe"),
      reason("equipment-fits", "equipment-missing", "step", 1),
    ]);
    expect(
      reasonsOf(inputOf([recipe], { protocol: { equipment: ["hob", "microwave"] } })),
    ).toEqual([]);
  });

  it("refuses a diet word for a history of an eating disorder only", () => {
    const recipe = changed((generated) => {
      generated.recipe.description = "Un plat léger, sans culpabilité.";
    });

    expect(
      reasonsOf(inputOf([recipe], { protocol: { flags: ["trouble-alimentaire"] } })),
    ).toEqual([reason("no-diet-words", "diet-word", "description")]);
    expect(reasonsOf(inputOf([recipe]))).toEqual([]);
  });

  it("calls the gate last: a recipe that the gate refuses is refused", () => {
    const safety: PatientSafetyData = {
      ...noExclusion,
      evictions: [{ term: "courgette", startsOn: null, endsOn: null }],
    };

    expect(reasonsOf(inputOf(undefined, { safety }))).toEqual([
      reason("gate-passes", "gate-incompatible", "recipe"),
    ]);
  });

  it("refuses an ingredient that the gate cannot read", () => {
    const recipe = changed((generated) => {
      ingredientOf(generated, 4).name = "zorglub";
    });

    expect(reasonsOf(inputOf([recipe]))).toContainEqual(
      reason("gate-passes", "gate-uncertain", "recipe"),
    );
  });

  describe("the day", () => {
    it("refuses protein below the validated target", () => {
      const result = checkGeneratedRecipes(
        inputOf(undefined, { protocol: { proteinGrams: 30 } }),
      );

      expect(result.recipes[0]?.status).toBe("accepted");
      expect(result.day.reasons).toEqual([
        reason("day-targets", "protein-below-target", "day"),
      ]);
      expect(result.status).toBe("refused");
    });

    it("refuses energy more than 10 % from the validated target", () => {
      const result = checkGeneratedRecipes(
        inputOf(undefined, { protocol: { energyKcal: 800 } }),
      );

      expect(result.day.reasons).toEqual([
        reason("day-targets", "energy-out-of-tolerance", "day"),
      ]);
    });

    it("accepts energy within 10 % of the validated target", () => {
      const result = checkGeneratedRecipes(
        inputOf(undefined, { protocol: { energyKcal: 490 } }),
      );

      expect(result.day.status).toBe("accepted");
    });

    it("refuses a recipe whose data cover less than 95 % of the mass", () => {
      const partial = new Map(values);
      partial.delete("200");
      const result = checkGeneratedRecipes(inputOf(undefined, { values: partial }));

      expect(result.day.reasons).toEqual([
        reason("day-targets", "coverage-too-low", "recipe", 0),
      ]);
    });

    it("refuses a day with no validated targets", () => {
      const result = checkGeneratedRecipes(
        inputOf(undefined, { protocol: { energyKcal: null, proteinGrams: null } }),
      );

      expect(result.day.reasons).toEqual([
        reason("day-targets", "no-energy-target", "day"),
        reason("day-targets", "no-protein-target", "day"),
      ]);
    });

    it("refuses a day with no recipe", () => {
      expect(checkGeneratedRecipes(inputOf([])).day.reasons).toEqual([
        reason("day-targets", "no-recipe", "day"),
      ]);
    });
  });
});

describe("recipeCheckChecks", () => {
  it("gives each check of the contract, with codes and no text", () => {
    const recipe = changed((generated) => {
      generated.title = "Riz au poulet";
    });
    const output = checkGeneratedRecipes(
      inputOf([recipe], {
        allowed: allowedOf(ALL_CODES.filter((code) => code !== "300")),
      }),
    );

    const checks = recipeCheckChecks(output);

    expect(checks.map((check) => check.id)).toEqual([...RECIPE_CHECKS]);
    expect(checks.find((check) => check.id === "ingredients-allowed")).toEqual({
      id: "ingredients-allowed",
      result: "fail",
      reason: "r0:not-allowed",
    });
    expect(checks.find((check) => check.id === "text-names-listed-foods")?.reason).toBe(
      "r0:food-not-listed",
    );
    expect(checks.find((check) => check.id === "gate-passes")?.result).toBe("pass");
    const stored = JSON.stringify({ output, checks });
    expect(stored).not.toContain("poulet");
    expect(stored).not.toContain("courgette");
  });
});
