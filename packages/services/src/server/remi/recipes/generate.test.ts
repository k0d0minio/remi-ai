import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";
import type { RecipeCheck } from "@remi/agent";

import {
  registerTextProvider,
  type ProviderRequest,
  type TextProvider,
} from "../../../ai/index";
import { lexiconIdOfFoodName, type GateFood } from "../../../ai/compatibility";
import { getDatabase, registerDatabase } from "../../../db/client";
import { patientActor } from "../../../db/services/access";
import { listConfirmedCookableFoods } from "../../../db/services/food-records";
import { getFoodNutrients } from "../../../db/services/foods";
import {
  listGeneratedRecipes,
  writeGeneratedRecipes,
} from "../../../db/services/generated-recipes";
import { getPatientCookingProfileForGeneration } from "../../../db/services/patient-cooking-profile";
import { skeletonUseFor } from "../../../db/services/recipe-skeletons";
import { createMemoryDatabase } from "../../../db/test-helpers";
import { defaultMealShareTable } from "../../../shared/meal-shares";
import { skeletonOf } from "../../../shared/recipe-skeletons";
import { mealShareTable } from "../../meal-shares";
import { loadProtocolSources } from "../protocol/load";
import { noPreferences, noSafetyExtras } from "../protocol/resolve";
import { glutenAllergy } from "../protocol/test-fixtures";
import { checkGeneratedRecipes } from "./check";
import { generatePatientRecipe, MAX_ATTEMPTS } from "./generate";

/**
 * The generation of one recipe (REM-198): the order of the steps, the retry,
 * the message of excuse and the journal. The reads of the database are
 * mocked, a fake provider answers, and the journal goes to the in-memory
 * database. The check of REM-195 is mocked: its own tests cover each reason.
 */

vi.mock("../protocol/load", () => ({ loadProtocolSources: vi.fn() }));
vi.mock("../../../db/services/patient-cooking-profile", () => ({
  getPatientCookingProfileForGeneration: vi.fn(),
}));
vi.mock("../../../db/services/food-records", () => ({
  listConfirmedCookableFoods: vi.fn(),
}));
vi.mock("../../../db/services/foods", () => ({ getFoodNutrients: vi.fn() }));
vi.mock("../../../db/services/generated-recipes", () => ({
  listGeneratedRecipes: vi.fn(),
  writeGeneratedRecipes: vi.fn(),
}));
vi.mock("../../../db/services/recipe-skeletons", () => ({
  skeletonUseFor: vi.fn(),
}));
vi.mock("../../meal-shares", () => ({ mealShareTable: vi.fn() }));
vi.mock("./check", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./check")>()),
  checkGeneratedRecipes: vi.fn(),
}));

const PATIENT = "11111111-1111-4111-8111-111111111111";
/** 11:30 in Brussels: the next meal is the lunch. */
const AT = new Date("2026-12-01T10:30:00Z");

const poelee = skeletonOf("poelee_legumineuse_cereale");
if (!poelee) {
  throw new Error("the skeleton of REM-193 is missing");
}

const gate = (code: string, name: string, lexicon: string): GateFood => ({
  code,
  name,
  status: "confirmed",
  cookable: true,
  contains: [],
  mayContain: [],
  lexiconId: lexiconIdOfFoodName(lexicon),
});

/**
 * One food for each required slot of the poêlée, no liquid, and the spices of
 * the profiles `mediterraneen` and `mexique_doux` (REM-243). The spices of
 * `inde_doux` are not confirmed, so that profile is not offered.
 */
const SPICES = [
  { gateFood: gate("11049", "Paprika, poudre", "paprika"), role: "herb_spice" },
  { gateFood: gate("11015", "Poivre noir, poudre", "poivre"), role: "herb_spice" },
  { gateFood: gate("11042", "Cumin, graine", "cumin"), role: "herb_spice" },
] as const;

const FOODS = [
  { gateFood: gate("20532", "Pois chiche, appertisé, égoutté", "pois chiche"), role: "protein" },
  { gateFood: gate("9100", "Riz blanc, cuit", "riz"), role: "starch" },
  { gateFood: gate("20009", "Poireau, cru", "poireau"), role: "vegetable" },
  { gateFood: gate("17270", "Huile d'olive vierge extra", "huile d'olive"), role: "fat" },
  ...SPICES,
] as const;

const SPICE_CODES = new Set<string>(SPICES.map((entry) => entry.gateFood.code));

type ConfirmedFoods = Awaited<ReturnType<typeof listConfirmedCookableFoods>>;

const confirmedOf = (
  entries: readonly { gateFood: GateFood; role: string }[],
): ConfirmedFoods =>
  entries.map((entry) => ({
    food: { subGroupNameFr: "" },
    role: entry.role,
    gateFood: entry.gateFood,
    kitchenUnits: null,
    confirmedAt: new Date("2026-11-01T00:00:00Z"),
    confirmedByName: "Morgane",
  })) as unknown as ConfirmedFoods;

const CHOICE = {
  foods: {
    legumineuse: "20532",
    cereale: "9100",
    legumes: "20009",
    matiere_grasse: "17270",
    aromates: null,
    herbes: null,
    acide: null,
  },
  profile: poelee.profiles[0],
};

const accepted: RecipeCheck = {
  date: "2026-12-01",
  status: "refused",
  recipes: [{ status: "accepted", reasons: [] }],
  // The day of one meal never reaches the day's targets: the verdict of the
  // recipe decides (Jamie, 2026-12-01).
  day: {
    status: "refused",
    reasons: [
      { check: "day-targets", code: "protein-below-target", place: "day", index: null },
    ],
  },
};

const refused: RecipeCheck = {
  ...accepted,
  recipes: [
    {
      status: "refused",
      reasons: [
        {
          check: "text-names-listed-foods",
          code: "food-not-listed",
          place: "step",
          index: 1,
        },
      ],
    },
  ],
};

/** A provider that answers the choice and the writing of each attempt. */
const provider = (
  seen: ProviderRequest[],
  options: { fail?: boolean } = {},
): TextProvider => ({
  name: "fake",
  generateText: async (request) => {
    seen.push(request);
    if (options.fail) {
      throw new Error("down");
    }
    if (request.prompt.includes("Emplacements et options")) {
      return { text: JSON.stringify(CHOICE), inputTokens: 300, outputTokens: 40 };
    }
    const keys = [...request.prompt.matchAll(/^- (e\d+) \(/gm)].map((m) => m[1]);
    return {
      text: JSON.stringify({
        title: "Poêlée de poireaux et pois chiches",
        steps: Object.fromEntries(
          keys.map((key) => [key, "Fais revenir les poireaux, puis ajoute les pois chiches."]),
        ),
      }),
      inputTokens: 400,
      outputTokens: 120,
    };
  },
});

let info: MockInstance;
let error: MockInstance;

const lines = (spy: MockInstance, event: string) =>
  spy.mock.calls
    .map(([text]) => {
      try {
        return JSON.parse(String(text)) as Record<string, unknown>;
      } catch {
        return null;
      }
    })
    .filter(
      (line): line is Record<string, unknown> => line?.event === event,
    );

const generate = async () => {
  const journals: Promise<void>[] = [];
  const result = await generatePatientRecipe(patientActor(PATIENT), PATIENT, {
    at: AT,
    keepAlive: (journal) => {
      journals.push(journal);
    },
  });
  await Promise.all(journals);
  return result;
};

// A database registers once for each process. The journal rows of a test are
// the rows that it adds.
beforeAll(() => {
  registerDatabase(createMemoryDatabase());
});

const stageRows = async () =>
  (
    await getDatabase()
      .collection<{ id: string; stage: string; kind: string }>("remi_stage_records")
      .findMany({}, { limit: 500 })
  ).items;

beforeEach(() => {
  vi.clearAllMocks();
  info = vi.spyOn(console, "info").mockImplementation(() => {});
  error = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(loadProtocolSources).mockResolvedValue({
    ok: true,
    data: {
      safety: glutenAllergy,
      dietNote: null,
      validated: null,
      preferences: noPreferences,
      safetyExtras: noSafetyExtras,
    },
  });
  vi.mocked(getPatientCookingProfileForGeneration).mockResolvedValue({
    ok: true,
    data: {
      level: 1,
      levelIsDefault: true,
      equipment: ["hob"],
      equipmentIsDefault: true,
      cuisines: [],
    },
  });
  vi.mocked(listConfirmedCookableFoods).mockResolvedValue(confirmedOf(FOODS));
  vi.mocked(getFoodNutrients).mockResolvedValue([
    { componentCode: "328", value: 150, marker: "exact" },
    { componentCode: "25000", value: 7, marker: "exact" },
  ] as unknown as Awaited<ReturnType<typeof getFoodNutrients>>);
  vi.mocked(listGeneratedRecipes).mockResolvedValue([]);
  vi.mocked(writeGeneratedRecipes).mockImplementation(async (_actor, _id, rows) => ({
    ok: true,
    data: rows.map((row) => ({ ...row, id: "33333333-3333-4333-8333-333333333333" })),
  }) as unknown as Awaited<ReturnType<typeof writeGeneratedRecipes>>);
  vi.mocked(skeletonUseFor).mockImplementation(async (key) =>
    key === poelee.key
      ? { usable: true, level: 1 }
      : { usable: false, reason: "meal" },
  );
  vi.mocked(mealShareTable).mockResolvedValue(defaultMealShareTable);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("generatePatientRecipe", () => {
  it("stores a recipe whose ingredient names come from the food records (AC 2)", async () => {
    const seen: ProviderRequest[] = [];
    registerTextProvider(provider(seen));
    vi.mocked(checkGeneratedRecipes).mockReturnValue(accepted);

    const result = await generate();

    expect(result.ok).toBe(true);
    const [, , rows] = vi.mocked(writeGeneratedRecipes).mock.calls[0] ?? [];
    const row = rows?.[0];
    expect(row?.templateId).toBeNull();
    expect(row?.meal).toBe("lunch");
    expect(row?.plannedOn).toBe("2026-12-01");
    expect(row?.title).toBe("Poêlée de poireaux et pois chiches");
    const content = row?.content as { skeleton: string; ingredients: { name: string; foodCode: string | null }[]; steps: { text: string }[] };
    expect(content.skeleton).toBe(poelee.key);
    const named = content.ingredients.filter(
      (ingredient) => ingredient.foodCode !== null && !SPICE_CODES.has(ingredient.foodCode),
    );
    expect(named.map((ingredient) => ingredient.name).sort()).toEqual(
      FOODS.filter((entry) => entry.role !== "herb_spice")
        .map((entry) => entry.gateFood.name)
        .sort(),
    );
    expect(content.steps.every((step) => step.text.startsWith("Fais revenir"))).toBe(true);
  });

  it("makes each model call one log line and one row of the journal (AC 5)", async () => {
    const seen: ProviderRequest[] = [];
    registerTextProvider(provider(seen));
    vi.mocked(checkGeneratedRecipes).mockReturnValue(accepted);

    const before = new Set((await stageRows()).map((row) => row.id));
    await generate();

    expect(seen).toHaveLength(2);
    expect(lines(info, "ai.generation")).toHaveLength(2);
    const added = (await stageRows()).filter((row) => !before.has(row.id));
    expect(added.filter((row) => row.kind === "model").map((row) => row.stage).sort()).toEqual([
      "generation/02-choisir",
      "generation/04-rediger",
    ]);
    expect(added.map((row) => row.stage)).toEqual(
      expect.arrayContaining([
        "generation/01-aliments-permis",
        "generation/03-controle-choix",
        "generation/05-controle",
      ]),
    );
  });

  it("makes a refused recipe again once, then gives the failure with the reason (AC 4)", async () => {
    const seen: ProviderRequest[] = [];
    registerTextProvider(provider(seen));
    vi.mocked(checkGeneratedRecipes).mockReturnValue(refused);

    const result = await generate();

    expect(result).toMatchObject({ ok: false, error: "upstream_failed" });
    expect(seen).toHaveLength(2 * MAX_ATTEMPTS);
    // The second attempt gives the codes of the refusal, never a text.
    expect(seen[2]?.prompt).toContain("codes du refus : text-names-listed-foods");
    expect(writeGeneratedRecipes).not.toHaveBeenCalled();
    const stopped = lines(error, "remi.recipe.generate").find(
      (line) => line.outcome === "stopped",
    );
    expect(stopped).toMatchObject({
      reason: "refused-twice",
      codes: ["text-names-listed-foods"],
    });
  });

  it("gives the failure at once when the provider fails (AC 4)", async () => {
    const seen: ProviderRequest[] = [];
    registerTextProvider(provider(seen, { fail: true }));

    const result = await generate();

    expect(result).toMatchObject({ ok: false, error: "upstream_failed" });
    expect(seen).toHaveLength(1);
    expect(
      lines(error, "remi.recipe.generate").find((line) => line.outcome === "stopped"),
    ).toMatchObject({ reason: "provider-failed" });
  });

  it("sends no id of the patient to the model", async () => {
    const seen: ProviderRequest[] = [];
    registerTextProvider(provider(seen));
    vi.mocked(checkGeneratedRecipes).mockReturnValue(accepted);

    await generate();

    for (const request of seen) {
      expect(request.prompt).not.toContain(PATIENT);
      expect(request.system ?? "").not.toContain(PATIENT);
    }
  });

  it("makes nothing when no skeleton can be filled", async () => {
    const seen: ProviderRequest[] = [];
    registerTextProvider(provider(seen));
    vi.mocked(listConfirmedCookableFoods).mockResolvedValue([]);

    const result = await generate();

    expect(result).toMatchObject({ ok: false, error: "upstream_failed" });
    expect(seen).toHaveLength(0);
  });

  it("offers the model only the profiles whose spices are allowed (REM-243)", async () => {
    const seen: ProviderRequest[] = [];
    registerTextProvider(provider(seen));

    await generate();

    const choice = seen.find((request) =>
      request.prompt.includes("Emplacements et options"),
    );
    expect(choice?.prompt).toContain("- mediterraneen :");
    expect(choice?.prompt).toContain("- mexique_doux :");
    expect(choice?.prompt).not.toContain("- inde_doux :");
  });

  it("writes the CIQUAL code of each spice on its line (REM-243)", async () => {
    registerTextProvider(provider([]));
    vi.mocked(checkGeneratedRecipes).mockReturnValue(accepted);

    await generate();

    const rows = vi.mocked(writeGeneratedRecipes).mock.calls[0]?.[2] ?? [];
    const ingredients = rows.flatMap((row) =>
      (row as { content: { ingredients: { name: string; foodCode: string | null }[] } })
        .content.ingredients,
    );
    expect(ingredients.length).toBeGreaterThan(0);
    expect(ingredients.filter(({ foodCode }) => foodCode === null)).toEqual([]);
  });

  it("makes nothing when no profile of the skeleton is allowed (REM-243, Q6)", async () => {
    const seen: ProviderRequest[] = [];
    registerTextProvider(provider(seen));
    vi.mocked(listConfirmedCookableFoods).mockResolvedValue(
      confirmedOf(FOODS.filter((entry) => entry.role !== "herb_spice")),
    );

    const result = await generate();

    expect(result).toMatchObject({ ok: false, error: "upstream_failed" });
    expect(seen).toHaveLength(0);
  });
});
