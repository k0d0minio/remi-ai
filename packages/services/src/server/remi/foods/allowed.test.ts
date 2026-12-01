import { describe, expect, it } from "vitest";

import {
  checkCompatibility,
  lexiconIdOfFoodName,
  type GateFood,
  type PatientSafetyData,
} from "../../../ai/compatibility";
import type { ProtocolSnapshot } from "../../../shared/protocol-snapshot";
import {
  gateSafetyOf,
  resolveProtocol,
  type ResolveProtocolInput,
} from "../protocol/resolve";
import { emptySnapshot, versionOf } from "../protocol/test-fixtures";
import {
  ALLOWED_FOODS_CHECKS,
  allowedFoods,
  allowedFoodsChecks,
  type AllowedFoodsInput,
} from "./allowed";
import type { GuidelineFood } from "./guidelines";

const DAY = "2026-12-01";

const food = (
  code: string,
  name: string,
  lexiconName: string | null,
  contains: string[],
  subGroupName: string,
  status: GateFood["status"] = "confirmed",
): GuidelineFood => ({
  gate: {
    code,
    name,
    status,
    cookable: true,
    contains,
    mayContain: [],
    lexiconId: lexiconName === null ? null : lexiconIdOfFoodName(lexiconName),
  },
  subGroupName,
});

const FOODS: readonly GuidelineFood[] = [
  food("13028", "Kiwi, pulpe et graines, cru", "kiwi", [], "fruits crus"),
  food("26036", "Saumon, cru, élevage", "saumon", ["fish:salmon"], "poissons crus"),
  food("19024", "Lait demi-écrémé, pasteurisé", "lait", ["milk", "lactose"], "laits"),
  food("20009", "Poireau, cru", "poireau", [], "légumes crus"),
  food("7110", "Pain complet ou intégral", "pain", ["gluten:wheat", "carb"], "pains"),
  food("20504", "Lentille verte, cuite à l'eau", "lentilles", ["carb"], "légumineuses cuites"),
  food("6250", "Bœuf, steak, cru", "bœuf", ["meat:beef"], "viandes crues"),
  food("28400", "Jambon cuit", "jambon", ["meat:pork"], "charcuteries"),
  food("13014", "Fraise, crue", "fraise", [], "fruits crus", "proposed"),
];

/** A patient who answered each question and has no exclusion. */
const noExclusion: PatientSafetyData = {
  allergens: [],
  noKnownAllergies: true,
  noKnownIntolerances: true,
  celiacDisease: false,
  diet: "omnivore",
  evictions: [],
};

const directive = (
  kind: "favour" | "limit" | "exclude",
  term: string,
  extra: Partial<ProtocolSnapshot["foodDirectives"][number]> = {},
): ProtocolSnapshot["foodDirectives"][number] => ({
  id: `00000000-0000-4000-8000-0000000001${String(term.length).padStart(2, "0")}`,
  kind,
  term,
  limitLevel: kind === "limit" ? "reduce" : null,
  startsOn: null,
  endsOn: null,
  durable: kind === "exclude",
  position: 0,
  ...extra,
});

const inputOf = (
  safety: PatientSafetyData,
  options: {
    directives?: ProtocolSnapshot["foodDirectives"];
    date?: string;
    foods?: readonly GuidelineFood[];
  } = {},
): AllowedFoodsInput => {
  const date = options.date ?? DAY;
  const resolveInput: ResolveProtocolInput = {
    date,
    validated: options.directives
      ? versionOf({ ...emptySnapshot, foodDirectives: options.directives })
      : null,
    safety,
    dietNote: null,
  };
  return {
    protocol: resolveProtocol(resolveInput),
    safety: gateSafetyOf(resolveInput),
    foods: options.foods ?? FOODS,
    date,
  };
};

const allowedNames = (input: AllowedFoodsInput) =>
  allowedFoods(input).allowed.map((entry) => entry.name);

const removedOf = (input: AllowedFoodsInput, code: string) =>
  allowedFoods(input).removed.find((entry) => entry.code === code);

const fishAllergy: PatientSafetyData = {
  ...noExclusion,
  allergens: [{ kind: "allergy", key: "fish", subKey: null, otherText: null }],
  noKnownAllergies: false,
};

const lactoseIntolerance: PatientSafetyData = {
  ...noExclusion,
  allergens: [
    { kind: "intolerance", key: "lactose", subKey: null, otherText: null },
  ],
  noKnownIntolerances: false,
};

const vegetarian: PatientSafetyData = { ...noExclusion, diet: "vegetarian" };

const kiwiEviction: PatientSafetyData = {
  ...noExclusion,
  evictions: [{ term: "kiwi", startsOn: null, endsOn: "2026-12-31" }],
};

/** The patients of the tests, one exclusion each. */
const PATIENTS: readonly (readonly [string, PatientSafetyData])[] = [
  ["no exclusion", noExclusion],
  ["fish allergy", fishAllergy],
  ["lactose intolerance", lactoseIntolerance],
  ["vegetarian diet", vegetarian],
  ["kiwi eviction", kiwiEviction],
];

describe("allowedFoods", () => {
  it.each(PATIENTS)(
    "holds no food that the gate refuses (%s)",
    (_, safety) => {
      const input = inputOf(safety);
      const list = allowedFoods(input);

      expect(list.status).toBe("listed");
      for (const entry of list.allowed) {
        const gate = FOODS.find((f) => f.gate.code === entry.code)?.gate;
        if (gate === undefined) {
          throw new Error(`no food ${entry.code}`);
        }
        expect(
          checkCompatibility(
            safety,
            { kind: "recipe", ingredients: [{ name: entry.name, food: gate }] },
            DAY,
          ).status,
        ).toBe("compatible");
      }
      expect(allowedFoodsChecks(input, list).map((c) => c.result)).toEqual(
        ALLOWED_FOODS_CHECKS.map(() => "pass"),
      );
    },
  );

  it("removes the fish for a fish allergy, with the reason of the gate", () => {
    const input = inputOf(fishAllergy);

    expect(allowedNames(input)).not.toContain("Saumon, cru, élevage");
    expect(removedOf(input, "26036")?.reasons[0]?.source).toBe("allergy");
  });

  it("removes the milk for a lactose intolerance", () => {
    const input = inputOf(lactoseIntolerance);

    expect(allowedNames(input)).not.toContain("Lait demi-écrémé, pasteurisé");
    expect(removedOf(input, "19024")?.reasons[0]?.source).toBe("intolerance");
  });

  it("removes the meat and the fish for a vegetarian diet", () => {
    const names = allowedNames(inputOf(vegetarian));

    expect(names).not.toContain("Saumon, cru, élevage");
    expect(names).not.toContain("Bœuf, steak, cru");
    expect(names).not.toContain("Jambon cuit");
    expect(names).toContain("Poireau, cru");
  });

  it("never lists a food that is not confirmed", () => {
    for (const [, safety] of PATIENTS) {
      expect(allowedNames(inputOf(safety))).not.toContain("Fraise, crue");
    }
  });

  describe("a total eviction with a period", () => {
    const evicted = (startsOn: string | null, endsOn: string | null) => ({
      ...noExclusion,
      evictions: [{ term: "kiwi", startsOn, endsOn }],
    });

    it("removes the food during its period", () => {
      const input = inputOf(evicted("2026-11-01", "2026-12-31"));

      expect(allowedNames(input)).not.toContain("Kiwi, pulpe et graines, cru");
      expect(removedOf(input, "13028")?.reasons[0]).toEqual({
        source: "eviction",
        rule: "kiwi",
        pastEnd: false,
      });
    });

    it("does not remove the food before its start date", () => {
      expect(allowedNames(inputOf(evicted("2026-12-10", null)))).toContain(
        "Kiwi, pulpe et graines, cru",
      );
    });

    it("still removes the food after its end date, marked pastEnd (Q1)", () => {
      const input = inputOf(evicted(null, "2026-11-20"));

      expect(allowedNames(input)).not.toContain("Kiwi, pulpe et graines, cru");
      expect(removedOf(input, "13028")?.reasons[0]?.pastEnd).toBe(true);
    });

    it("no longer removes the food once the practitioner ended it", () => {
      expect(allowedNames(inputOf(noExclusion))).toContain(
        "Kiwi, pulpe et graines, cru",
      );
    });

    it("removes the food for a validated eviction too", () => {
      const input = inputOf(noExclusion, {
        directives: [directive("exclude", "kiwi")],
      });

      expect(allowedNames(input)).not.toContain("Kiwi, pulpe et graines, cru");
    });
  });

  describe("the marks", () => {
    const marksOf = (input: AllowedFoodsInput, code: string) =>
      allowedFoods(input).allowed.find((entry) => entry.code === code)?.marks;

    const input = inputOf(noExclusion, {
      directives: [directive("favour", "poisson"), directive("limit", "lait")],
    });

    it("marks a food to favour with the term of the protocol", () => {
      expect(marksOf(input, "26036")?.favour).toBe("poisson");
    });

    it("marks a food to limit with its level", () => {
      expect(marksOf(input, "19024")?.limit).toEqual({
        term: "lait",
        level: "reduce",
      });
    });

    it("gives no guideline mark to a food that the protocol marks", () => {
      expect(marksOf(input, "26036")?.guideline).toBeNull();
    });

    it("marks the Belgian guidelines where the protocol says nothing", () => {
      expect(marksOf(input, "6250")?.guideline).toEqual({
        kind: "limit",
        label: "Viande rouge",
      });
      expect(marksOf(input, "28400")?.guideline).toEqual({
        kind: "limit",
        label: "Viande transformée",
      });
      expect(marksOf(input, "20504")?.guideline?.kind).toBe("favour");
      expect(marksOf(input, "7110")?.guideline).toEqual({
        kind: "favour",
        label: "Céréales complètes",
      });
      expect(marksOf(input, "20009")?.guideline).toBeNull();
    });

    it("marks a food in season for the month of the day", () => {
      expect(marksOf(input, "20009")?.season).toBe(true);
      expect(
        marksOf(inputOf(noExclusion, { date: "2026-07-01" }), "20009")?.season,
      ).toBe(false);
    });

    it("passes each check", () => {
      expect(
        allowedFoodsChecks(input, allowedFoods(input)).every(
          (entry) => entry.result === "pass",
        ),
      ).toBe(true);
    });
  });

  describe("no list", () => {
    it("gives no list for an intolerance with no food table (D-33)", () => {
      const list = allowedFoods(
        inputOf({
          ...noExclusion,
          allergens: [
            { kind: "intolerance", key: "fructose", subKey: null, otherText: null },
          ],
          noKnownIntolerances: false,
        }),
      );

      expect(list.status).toBe("no-list");
      expect(list.allowed).toEqual([]);
      expect(list.blockers).toEqual([
        { kind: "unresolved_exclusion", subject: "fructose" },
      ]);
    });

    it("gives no list when the patient did not answer on allergies", () => {
      const list = allowedFoods(
        inputOf({ ...noExclusion, noKnownAllergies: null }),
      );

      expect(list.status).toBe("no-list");
      expect(list.blockers).toEqual([
        { kind: "missing_patient_data", subject: "allergies" },
      ]);
    });
  });

  describe("the checks", () => {
    it("fail when a food of the list does not pass the gate", () => {
      const input = inputOf(fishAllergy);
      const list = allowedFoods(inputOf(noExclusion));
      const checks = allowedFoodsChecks(input, list);

      expect(checks.find((c) => c.id === "gate-agrees")).toMatchObject({
        result: "fail",
        reason: "26036",
      });
    });

    it("fail when a guideline marks a food that the protocol marks", () => {
      const input = inputOf(noExclusion);
      const list = allowedFoods(input);
      const loud = {
        ...list,
        allowed: list.allowed.map((entry) => ({
          ...entry,
          marks: {
            ...entry.marks,
            favour: "poisson",
            guideline: { kind: "favour" as const, label: "Poisson" },
          },
        })),
      };
      const checks = allowedFoodsChecks(input, loud);

      expect(checks.find((c) => c.id === "guidelines-where-silent")?.result).toBe(
        "fail",
      );
      expect(checks.find((c) => c.id === "marks-from-protocol")?.result).toBe(
        "fail",
      );
    });
  });
});
