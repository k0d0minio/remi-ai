import { describe, expect, it } from "vitest";
import {
  checkCompatibility,
  type PatientSafetyData,
} from "../ai/compatibility";
import {
  cookedRiceRule,
  coreTemperatureRules,
  foodSafetySources,
  minCoreTemperatureFor,
  PREGNANCY_FLAG,
  pregnancyExclusions,
  pregnancyFoodsUnknownToTheGate,
  pregnancyMeatRule,
  RAW_WORDS,
  type FoodSafetySource,
} from "./food-safety";

/** A patient with no exclusion: the gate then judges the food name alone. */
const noExclusion: PatientSafetyData = {
  allergens: [],
  noKnownAllergies: true,
  noKnownIntolerances: true,
  celiacDisease: false,
  diet: null,
  evictions: [],
};

const gateKnows = (name: string) =>
  checkCompatibility(
    noExclusion,
    { kind: "recipe", ingredients: [{ name }] },
    "2026-12-01",
  ).status === "compatible";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const allRules: readonly {
  id: string;
  label: string;
  belgianSource: boolean;
  sources: readonly FoodSafetySource[];
}[] = [
  ...coreTemperatureRules,
  pregnancyMeatRule,
  cookedRiceRule,
  ...pregnancyExclusions,
];

describe("the sources of the food-safety constants", () => {
  const checkSource = (source: FoodSafetySource) => {
    expect(source.body.trim()).not.toBe("");
    expect(source.title.trim()).not.toBe("");
    expect(source.url).toMatch(/^https:\/\/\S+$/);
    expect(source.readOn).toMatch(ISO_DAY);
  };

  it("gives each source a body, a title, an address and a date", () => {
    for (const source of Object.values(foodSafetySources)) {
      checkSource(source);
    }
  });

  it("gives each constant at least one source", () => {
    for (const rule of allRules) {
      expect(rule.sources.length, rule.id).toBeGreaterThan(0);
      for (const source of rule.sources) {
        checkSource(source);
      }
    }
  });

  it("gives each constant a unique id and a label", () => {
    const ids = allRules.map((rule) => rule.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const rule of allRules) {
      expect(rule.label.trim(), rule.id).not.toBe("");
    }
  });

  it("marks a Belgian source only where a Belgian text gives the rule", () => {
    for (const rule of allRules) {
      const belgian = rule.sources.some(
        (source) => source === foodSafetySources.sciensano,
      );
      expect(rule.belgianSource, rule.id).toBe(belgian);
    }
  });
});

describe("the core temperatures", () => {
  it.each([
    ["volaille-morceaux", 74],
    ["volaille-entiere", 82],
    ["viande-hachee", 71],
    ["viande-rouge-piece", 63],
    ["porc-piece", 71],
    ["plat-aux-oeufs", 74],
    ["poisson", 70],
    ["fruits-de-mer", 74],
    ["restes", 74],
  ] as const)("%s is %i °C at least", (id, value) => {
    expect(coreTemperatureRules.find((rule) => rule.id === id)?.minCoreC).toBe(
      value,
    );
    expect(minCoreTemperatureFor(id, [])).toBe(value);
  });

  it("lists exactly the rules that the test covers", () => {
    expect(coreTemperatureRules).toHaveLength(9);
  });

  it("names only foods that the gate knows", () => {
    for (const rule of coreTemperatureRules) {
      for (const food of rule.foods) {
        expect(gateKnows(food), `${rule.id}: ${food}`).toBe(true);
      }
    }
  });

  it("stays in the range that a recipe step accepts (50 to 100 °C)", () => {
    for (const rule of [...coreTemperatureRules, pregnancyMeatRule]) {
      expect(rule.minCoreC).toBeGreaterThanOrEqual(50);
      expect(rule.minCoreC).toBeLessThanOrEqual(100);
    }
  });
});

describe("the stricter temperature of a pregnancy (Q6)", () => {
  it("raises a red-meat piece to 70 °C for a pregnancy", () => {
    expect(pregnancyMeatRule.minCoreC).toBe(70);
    expect(minCoreTemperatureFor("viande-rouge-piece", [PREGNANCY_FLAG])).toBe(
      70,
    );
  });

  it("never lowers a rule that is already above 70 °C", () => {
    expect(minCoreTemperatureFor("volaille-morceaux", [PREGNANCY_FLAG])).toBe(
      74,
    );
    expect(minCoreTemperatureFor("viande-hachee", [PREGNANCY_FLAG])).toBe(71);
  });

  it("does not change fish or dishes", () => {
    expect(minCoreTemperatureFor("poisson", [PREGNANCY_FLAG])).toBe(70);
    expect(minCoreTemperatureFor("restes", [PREGNANCY_FLAG])).toBe(74);
  });

  it("applies to the pregnancy profile only", () => {
    for (const flag of ["trouble-alimentaire", "renal", "75-ans-et-plus"]) {
      expect(minCoreTemperatureFor("viande-rouge-piece", [flag])).toBe(63);
    }
    expect(minCoreTemperatureFor("viande-rouge-piece", [])).toBe(63);
  });
});

describe("the cooked rice", () => {
  it("is cooled within 1 hour, eaten within 24 hours, reheated once", () => {
    expect(cookedRiceRule.coolWithinMinutes).toBe(60);
    expect(cookedRiceRule.eatWithinHours).toBe(24);
    expect(cookedRiceRule.maxReheats).toBe(1);
  });

  it("names a food that the gate knows", () => {
    for (const food of cookedRiceRule.foods) {
      expect(gateKnows(food)).toBe(true);
    }
  });
});

describe("the pregnancy exclusions (Q5)", () => {
  it("covers the six groups of the decision", () => {
    expect(pregnancyExclusions.map((exclusion) => exclusion.id)).toEqual([
      "lait-cru",
      "fromage-pate-molle-persillee",
      "viande-crue",
      "charcuterie-crue",
      "foie",
      "poisson-fume",
      "poisson-cru",
      "fruits-de-mer-crus",
      "oeuf-cru",
      "mayonnaise",
      "espadon-requin-marlin",
    ]);
  });

  it("names only foods that the gate knows", () => {
    for (const exclusion of pregnancyExclusions) {
      expect(exclusion.foods.length, exclusion.id).toBeGreaterThan(0);
      for (const food of exclusion.foods) {
        expect(gateKnows(food), `${exclusion.id}: ${food}`).toBe(true);
      }
    }
  });

  it("says what makes a food raw for each raw exclusion", () => {
    const raw = pregnancyExclusions.filter(
      (exclusion) => exclusion.when === "raw",
    );
    expect(raw.map((exclusion) => exclusion.id)).toEqual([
      "lait-cru",
      "viande-crue",
      "charcuterie-crue",
      "poisson-cru",
      "fruits-de-mer-crus",
      "oeuf-cru",
    ]);
    for (const word of ["cru", "crue", "tartare", "coulant", "au lait cru"]) {
      expect(RAW_WORDS).toContain(word);
    }
  });

  it("excludes liver, smoked salmon and swordfish each time", () => {
    const always = pregnancyExclusions
      .filter((exclusion) => exclusion.when === "always")
      .flatMap((exclusion) => exclusion.foods);
    for (const food of ["foie", "foie gras", "saumon fumé", "espadon"]) {
      expect(always).toContain(food);
    }
  });

  it("excludes a tartare as raw meat, now that the gate knows it (REM-242)", () => {
    const rawMeat = pregnancyExclusions.find(
      (exclusion) => exclusion.id === "viande-crue",
    );
    expect(rawMeat?.foods).toContain("tartare");
    expect(pregnancyFoodsUnknownToTheGate).not.toContain("tartare");
  });

  it("lists as unknown only foods that the gate never shows", () => {
    for (const food of pregnancyFoodsUnknownToTheGate) {
      expect(gateKnows(food), food).toBe(false);
    }
  });
});
