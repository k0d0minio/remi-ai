import { describe, expect, it } from "vitest";
import {
  contradictionIds,
  redactContradictions,
  type ContradictionId,
  type ResolvedProtocol,
} from "@remi/agent";

import {
  CONTRADICTION_CHECKS,
  blockingContradictions,
  contradictionChecks,
  findContradictions,
} from "./contradictions";
import {
  noPreferences,
  resolveProtocol,
  type ResolveProtocolInput,
} from "./resolve";
import {
  TODAY,
  fullSnapshot,
  glutenAllergy,
  versionOf,
} from "./test-fixtures";

const input = (
  overrides: Partial<ResolveProtocolInput> = {},
): ResolveProtocolInput => ({
  date: TODAY,
  validated: versionOf(fullSnapshot),
  safety: glutenAllergy,
  dietNote: null,
  ...overrides,
});

/** The base value has no contradiction: each test breaks one thing. */
const base = (): ResolvedProtocol => resolveProtocol(input());

const idsOf = (protocol: ResolvedProtocol) =>
  findContradictions(protocol).map((entry) => entry.id);

const only = (protocol: ResolvedProtocol, id: ContradictionId) =>
  findContradictions(protocol).find((entry) => entry.id === id);

describe("findContradictions — a protocol with none", () => {
  it("finds no contradiction in the base protocol", () => {
    expect(findContradictions(base())).toEqual([]);
  });

  it("finds none in a protocol with no validated version except the calorie target", () => {
    expect(idsOf(resolveProtocol(input({ validated: null })))).toEqual([
      "calorie-target-missing",
    ]);
  });
});

describe("findContradictions — the eight contradictions of the design (REM-212)", () => {
  it("1. the protein in g/day disagrees with the protein % of the breakdown: flagged", () => {
    // 1900 kcal at 25 % is 118.75 g. The target is 90 g: 24 % away.
    expect(only(base(), "protein-vs-split")).toBeUndefined();
    const protocol = base();
    protocol.parameters.proteinGrams = 90;
    protocol.parameters.energyKcal = 1900;
    protocol.parameters.breakdown = {
      mode: "none",
      carbohydratePct: 45,
      fatPct: 30,
      proteinPct: 25,
      orientation: null,
    };

    expect(only(protocol, "protein-vs-split")).toMatchObject({
      severity: "flagged",
      blocks: [],
    });
  });

  it("1. accepts a protein target within the tolerance of the breakdown", () => {
    const protocol = base();
    protocol.parameters.energyKcal = 1900;
    protocol.parameters.breakdown = {
      mode: "none",
      carbohydratePct: 45,
      fatPct: 30,
      proteinPct: 25,
      orientation: null,
    };
    // 25 % of 1900 kcal is 118.75 g. 115 g is 3 % away.
    protocol.parameters.proteinGrams = 115;

    expect(only(protocol, "protein-vs-split")).toBeUndefined();
  });

  it("1. cannot compare without the energy, the protein or the percentage", () => {
    const protocol = base();
    protocol.parameters.energyKcal = null;

    expect(only(protocol, "protein-vs-split")).toBeUndefined();
  });

  it("2. a percentage out of bounds: flagged, with the value as subject", () => {
    const protocol = base();
    protocol.parameters.breakdown = {
      mode: "none",
      carbohydratePct: 130,
      fatPct: 30,
      proteinPct: 25,
      orientation: null,
    };

    const found = only(protocol, "split-incoherent");
    expect(found).toMatchObject({ severity: "flagged", blocks: [] });
    expect(found?.subjects.map((entry) => entry.label)).toEqual([
      "glucides 130 %",
    ]);
  });

  it("2. a sum far from 100 %: flagged", () => {
    const protocol = base();
    protocol.parameters.breakdown = {
      mode: "none",
      carbohydratePct: 20,
      fatPct: 20,
      proteinPct: 20,
      orientation: null,
    };

    expect(only(protocol, "split-incoherent")?.subjects[0]?.label).toBe(
      "somme de 60 %",
    );
  });

  it("2. does not flag a sum near 100 %, or a breakdown with an empty field", () => {
    const near = base();
    near.parameters.breakdown = {
      mode: "none",
      carbohydratePct: 48,
      fatPct: 30,
      proteinPct: 25,
      orientation: null,
    };
    const empty = base();
    // E2 and E4: the practitioner fills carbohydrates and fat later.
    empty.parameters.breakdown = {
      mode: "practitioner",
      carbohydratePct: null,
      fatPct: null,
      proteinPct: 22,
      orientation: null,
    };

    expect(only(near, "split-incoherent")).toBeUndefined();
    expect(only(empty, "split-incoherent")).toBeUndefined();
  });

  it("3. the orientation of a meal is not compatible with the diet: flagged, the meal is adapted", () => {
    const protocol = resolveProtocol(
      input({ safety: { ...glutenAllergy, diet: "ketogenic" } }),
    );
    protocol.parameters.mealOrientations = [
      { slot: "snack", orientation: "carb_leaning" },
      { slot: "lunch", orientation: "complete_balanced" },
    ];

    const found = only(protocol, "orientation-vs-diet");
    expect(found).toMatchObject({ severity: "flagged", blocks: [] });
    expect(found?.subjects.map((entry) => entry.label)).toEqual(["collation"]);
  });

  it("3. finds none for a diet with no refused orientation", () => {
    expect(only(base(), "orientation-vs-diet")).toBeUndefined();
  });

  it("4. a food to favour that is also a total eviction: blocking for the activation (Q5)", () => {
    const protocol = resolveProtocol(
      input({
        validated: versionOf({
          ...fullSnapshot,
          foodDirectives: [
            {
              id: "00000000-0000-4000-8000-000000000401",
              kind: "favour",
              term: "fromage",
              limitLevel: null,
              startsOn: null,
              endsOn: null,
              durable: false,
              position: 0,
            },
            {
              id: "00000000-0000-4000-8000-000000000402",
              kind: "exclude",
              term: "produits laitiers",
              limitLevel: null,
              startsOn: null,
              endsOn: null,
              durable: true,
              position: 0,
            },
          ],
        }),
      }),
    );

    const found = only(protocol, "favour-and-eviction");
    expect(found).toMatchObject({
      severity: "blocking",
      blocks: ["activation"],
    });
    expect(found?.subjects).toEqual([{ label: "fromage", freeText: false }]);
    // The value is not changed by REMI: the favour is not served, and nothing more.
    expect(protocol.optimisation.favours).toEqual([]);
  });

  it("4. an eviction that is not validated yet removes the favour and is not this contradiction (Q8)", () => {
    const protocol = resolveProtocol(
      input({
        validated: versionOf({
          ...fullSnapshot,
          foodDirectives: [
            {
              id: "00000000-0000-4000-8000-000000000411",
              kind: "favour",
              term: "fromage",
              limitLevel: null,
              startsOn: null,
              endsOn: null,
              durable: false,
              position: 0,
            },
          ],
        }),
        safety: {
          ...glutenAllergy,
          evictions: [{ term: "produits laitiers", startsOn: null, endsOn: null }],
        },
      }),
    );

    // The favour is not served, because the eviction applies at once.
    expect(protocol.optimisation.favours).toEqual([]);
    expect(protocol.overridden).toEqual([
      { term: "fromage", kind: "favour", by: "live-eviction" },
    ]);
    // The contradictions read the validated protocol only.
    expect(only(protocol, "favour-and-eviction")).toBeUndefined();
    expect(
      blockingContradictions(findContradictions(protocol), "activation"),
    ).toEqual([]);
  });

  it("4. a favour and a limit on the same term is not this contradiction: the limit wins", () => {
    const protocol = base();
    protocol.overridden = [{ term: "sucre", kind: "favour", by: "limit" }];

    expect(only(protocol, "favour-and-eviction")).toBeUndefined();
  });

  it("5. a preference of the patient that an allergy contradicts: flagged, the preference is ignored (Q7)", () => {
    const protocol = resolveProtocol(
      input({
        safety: {
          ...glutenAllergy,
          allergens: [
            { kind: "allergy", key: "peanuts", subKey: null, otherText: null },
          ],
        },
        preferences: { ...noPreferences, tastes: ["arachides"] },
      }),
    );

    const found = only(protocol, "preference-vs-allergy");
    expect(found).toMatchObject({ severity: "flagged", blocks: [] });
    expect(found?.subjects).toEqual([{ label: "arachides", freeText: true }]);
    expect(protocol.preferences.tastes).toEqual([]);
  });

  it("5. the journal keeps no text of the patient in the subjects", () => {
    const protocol = base();
    protocol.preferences.ignored = [
      { text: "SECRET-TASTE", reason: "conflicts_with_allergy" },
    ];

    const kept = JSON.stringify(
      redactContradictions(findContradictions(protocol)),
    );

    expect(kept).not.toContain("SECRET-TASTE");
    expect(kept).toContain("preference-vs-allergy");
  });

  it("6. targets that the meals that are on cannot carry: flagged", () => {
    const protocol = base();
    // 90 g of protein is 360 kcal: it does not fit in 300 kcal.
    protocol.parameters.energyKcal = 300;
    protocol.parameters.proteinGrams = 90;

    expect(only(protocol, "targets-infeasible")).toMatchObject({
      severity: "flagged",
      blocks: [],
    });
  });

  it("6. no meal is on while a target exists: flagged", () => {
    const protocol = base();
    protocol.frame.meals = [
      { slot: "breakfast", state: "off" },
      { slot: "lunch", state: "off" },
      { slot: "snack", state: "off" },
      { slot: "dinner", state: "removed_by_fasting" },
    ];

    const found = only(protocol, "targets-infeasible");
    expect(found?.subjects.map((entry) => entry.label)).toEqual([
      "aucun repas actif",
    ]);
  });

  it("6. does not read a meal that is not entered as a meal that is off", () => {
    const protocol = base();
    protocol.frame.meals = [
      { slot: "breakfast", state: "not_entered" },
      { slot: "lunch", state: "not_entered" },
      { slot: "snack", state: "not_entered" },
      { slot: "dinner", state: "not_entered" },
    ];

    expect(only(protocol, "targets-infeasible")).toBeUndefined();
  });

  it("7. no validated calorie target: blocking for the generation, not for the activation (Q6)", () => {
    const protocol = base();
    protocol.parameters.energyKcal = null;

    const found = only(protocol, "calorie-target-missing");
    expect(found).toMatchObject({
      severity: "blocking",
      blocks: ["generation"],
    });
    expect(blockingContradictions(findContradictions(protocol), "generation"))
      .toHaveLength(1);
    expect(blockingContradictions(findContradictions(protocol), "activation"))
      .toEqual([]);
  });

  it("8. a risk profile with no review chosen: blocking for the generation", () => {
    const protocol = base();
    protocol.safety.riskProfile = { flags: ["grossesse"], reviewChoice: null };

    expect(only(protocol, "risk-profile-without-review")).toMatchObject({
      severity: "blocking",
      blocks: ["generation"],
    });
  });

  it("8. a risk profile with a review chosen, or no risk profile: no contradiction", () => {
    const reviewed = base();
    reviewed.safety.riskProfile = { flags: ["grossesse"], reviewChoice: "full" };

    expect(only(reviewed, "risk-profile-without-review")).toBeUndefined();
    expect(only(base(), "risk-profile-without-review")).toBeUndefined();
  });

  it("covers each of the eight contradictions of the design, in the order of the design", () => {
    expect(contradictionIds).toEqual([
      "protein-vs-split",
      "split-incoherent",
      "orientation-vs-diet",
      "favour-and-eviction",
      "preference-vs-allergy",
      "targets-infeasible",
      "calorie-target-missing",
      "risk-profile-without-review",
    ]);
  });
});

describe("the checks of the contradictions", () => {
  it("has one check for each contradiction, as the contract says", () => {
    expect([...CONTRADICTION_CHECKS]).toEqual([...contradictionIds]);
  });

  it("passes each check when nothing is found", () => {
    const checks = contradictionChecks([]);

    expect(checks).toHaveLength(8);
    expect(checks.every((check) => check.result === "pass")).toBe(true);
  });

  it("fails the check of a contradiction that is found, with the severity and the count as the reason", () => {
    const protocol = base();
    protocol.parameters.energyKcal = null;

    const checks = contradictionChecks(findContradictions(protocol));

    expect(checks.find((check) => check.id === "calorie-target-missing")).toEqual({
      id: "calorie-target-missing",
      result: "fail",
      reason: "blocking:1",
    });
    expect(
      checks.filter((check) => check.result === "fail").map((check) => check.id),
    ).toEqual(["calorie-target-missing"]);
  });
});
