import { describe, expect, it } from "vitest";
import { redactResolvedProtocol, resolvedProtocolSchema } from "@remi/agent";

import type { PatientSafetyData } from "../../../ai/compatibility";
import type { ProtocolSnapshot } from "../../../shared/protocol-snapshot";
import {
  PROTOCOL_CHECKS,
  noPreferences,
  protocolChecks,
  resolveProtocol,
  type ResolveProtocolInput,
} from "./resolve";
import {
  TODAY,
  emptySnapshot,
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

/** The snapshot of the full fixture with the food directives of the test. */
const withDirectives = (
  directives: readonly [
    kind: "favour" | "limit" | "exclude",
    term: string,
    level?: "reduce" | "rare",
  ][],
): ProtocolSnapshot => ({
  ...fullSnapshot,
  foodDirectives: directives.map(([kind, term, level], index) => ({
    id: `00000000-0000-4000-8000-0000000001${String(index).padStart(2, "0")}`,
    kind,
    term,
    limitLevel: kind === "limit" ? (level ?? null) : null,
    startsOn: null,
    endsOn: null,
    durable: kind === "exclude",
    position: index,
  })),
});

describe("resolveProtocol — the five levels and the transversal items (REM-212)", () => {
  const resolved = resolveProtocol(input());

  it("passes the schema of the resolved protocol, version 1", () => {
    expect(resolvedProtocolSchema.safeParse(resolved).success).toBe(true);
    expect(resolved.schemaVersion).toBe(1);
    expect(resolved.date).toBe(TODAY);
    expect(resolved.protocolVersion).toEqual({
      number: 2,
      validatedAt: "2026-11-20T10:00:00.000Z",
    });
  });

  it("level 1: the allergy, the intolerance, the coeliac line and the evictions with their period", () => {
    const value = resolveProtocol(
      input({
        safety: {
          ...glutenAllergy,
          allergens: [
            ...glutenAllergy.allergens,
            { kind: "intolerance", key: "lactose", subKey: null, otherText: null },
          ],
          celiacDisease: true,
        },
      }),
    );

    expect(value.safety.exclusions.map((entry) => [entry.kind, entry.label])).toEqual([
      ["allergy", "Allergie : Céréales contenant du gluten"],
      ["intolerance", "Intolérance : Lactose"],
      [
        "coeliac",
        "Gluten — exclusion stricte, contaminations croisées comprises (maladie cœliaque)",
      ],
      ["eviction", "Éviction totale demandée par le praticien : kiwi"],
    ]);
    const eviction = value.safety.exclusions.at(-1);
    expect(eviction).toMatchObject({ durable: true, startsOn: null, endsOn: null });
    expect(value.safety.unanswered).toBe(false);
  });

  it("level 1: an eviction has its period", () => {
    const value = resolveProtocol(
      input({
        validated: versionOf({
          ...fullSnapshot,
          foodDirectives: [
            {
              id: "00000000-0000-4000-8000-000000000199",
              kind: "exclude",
              term: "porc",
              limitLevel: null,
              startsOn: "2026-12-01",
              endsOn: "2026-12-31",
              durable: false,
              position: 0,
            },
          ],
        }),
      }),
    );

    expect(value.safety.exclusions.at(-1)).toMatchObject({
      kind: "eviction",
      startsOn: "2026-12-01",
      endsOn: "2026-12-31",
      durable: false,
    });
  });

  it("level 1: an answer that is missing is not an empty list", () => {
    const value = resolveProtocol(
      input({
        safety: { ...glutenAllergy, allergens: [], noKnownAllergies: null },
      }),
    );

    expect(value.safety.unanswered).toBe(true);
    expect(
      value.safety.exclusions.filter((entry) => entry.kind === "allergy"),
    ).toEqual([]);
  });

  it("level 2: the diet, the instruction, the recommendations of a meal, the limits and the meals", () => {
    expect(resolved.frame.diet).toEqual({
      key: "omnivore",
      label: "Omnivore",
      note: null,
    });
    expect(resolved.frame.instruction).toBe("Priorité aux légumes.");
    // « nutrition » and « habit » concern a meal. Monitoring and sleep do not.
    expect(resolved.frame.recommendations).toEqual([
      { title: "Un légume à chaque repas", detail: "Cru ou cuit" },
      { title: "Manger sans écran", detail: "" },
    ]);
    expect(resolved.frame.limits).toEqual([
      { term: "sucre", status: "resolved", level: "reduce" },
    ]);
    expect(resolved.frame.meals).toEqual([
      { slot: "breakfast", state: "on" },
      { slot: "lunch", state: "on" },
      { slot: "snack", state: "off" },
      { slot: "dinner", state: "on" },
    ]);
    expect(resolved.frame.fasting).toBe("none");
  });

  it("level 2: a meal that the fasting removes is removed, whatever its switch says", () => {
    const value = resolveProtocol(
      input({
        validated: versionOf({
          ...fullSnapshot,
          mealConfiguration: {
            meals: {
              breakfast: { enabled: true, orientation: "protein_fat" },
              lunch: { enabled: true, orientation: "complete_balanced" },
              snack: { enabled: false, orientation: "carb_leaning" },
              dinner: { enabled: true, orientation: "light_plant" },
            },
            fasting: "skip_breakfast",
          },
        }),
      }),
    );

    expect(value.frame.meals[0]).toEqual({
      slot: "breakfast",
      state: "removed_by_fasting",
    });
    expect(value.parameters.mealOrientations.map((entry) => entry.slot)).toEqual([
      "lunch",
      "dinner",
    ]);
  });

  it("level 3: the calorie target, the protein target, the breakdown and the orientation of each meal", () => {
    expect(resolved.parameters).toEqual({
      energyKcal: 1900,
      proteinGrams: 90,
      breakdown: {
        mode: "none",
        carbohydratePct: 50,
        fatPct: 31,
        proteinPct: 19,
        orientation: "Orientation A",
      },
      mealOrientations: [
        { slot: "breakfast", orientation: "protein_fat" },
        { slot: "lunch", orientation: "complete_balanced" },
        { slot: "dinner", orientation: "light_plant" },
      ],
    });
  });

  it("level 4: the main goal, the secondary goals and the foods to favour", () => {
    expect(resolved.optimisation.mainGoal).toEqual({
      title: "Plus d'énergie",
      detail: "3/10",
    });
    expect(resolved.optimisation.secondaryGoals).toEqual([
      { title: "Mieux dormir", detail: "" },
    ]);
    expect(resolved.optimisation.favours).toEqual([
      { term: "légumineuses", status: "unknown" },
    ]);
  });

  it("level 5: the settings and the tastes of the patient", () => {
    const value = resolveProtocol(
      input({
        preferences: {
          cookingLevel: "débutant",
          equipment: ["four"],
          cuisines: ["italienne"],
          tastes: ["le curry"],
        },
      }),
    );

    expect(value.preferences).toEqual({
      cookingLevel: "débutant",
      equipment: ["four"],
      cuisines: ["italienne"],
      tastes: ["le curry"],
      ignored: [],
    });
  });

  it("transversal: the supplements and the lifestyle advice", () => {
    expect(resolved.transversal.supplements).toEqual([
      { name: "Magnésium", dose: "300 mg", timing: "le soir", reason: "fatigue" },
    ]);
    expect(resolved.transversal.lifestyleAdvice).toEqual([
      { category: "sleep", title: "Se coucher avant 23 h", detail: "" },
    ]);
  });

  it("has level 1 and the diet only when no version is validated", () => {
    const value = resolveProtocol(input({ validated: null }));

    expect(value.protocolVersion).toBeNull();
    expect(value.safety.exclusions).toHaveLength(1);
    expect(value.frame).toMatchObject({
      instruction: null,
      recommendations: [],
      limits: [],
      meals: [],
      fasting: null,
    });
    expect(value.frame.diet.key).toBe("omnivore");
    expect(value.parameters).toEqual({
      energyKcal: null,
      proteinGrams: null,
      breakdown: null,
      mealOrientations: [],
    });
    expect(value.optimisation).toEqual({
      mainGoal: null,
      secondaryGoals: [],
      favours: [],
    });
    expect(value.transversal).toEqual({ supplements: [], lifestyleAdvice: [] });
    expect(resolvedProtocolSchema.safeParse(value).success).toBe(true);
  });
});

describe("resolveProtocol — what is live and what is validated (REM-212)", () => {
  it("shows an allergy, an intolerance and a diet that the patient changed, with no new validation", () => {
    const before = resolveProtocol(input());
    const changed: PatientSafetyData = {
      ...glutenAllergy,
      allergens: [
        ...glutenAllergy.allergens,
        { kind: "allergy", key: "peanuts", subKey: null, otherText: null },
        { kind: "intolerance", key: "lactose", subKey: null, otherText: null },
      ],
      diet: "vegan",
    };

    // The same validated version: nothing was validated again.
    const after = resolveProtocol(input({ safety: changed }));

    expect(before.safety.exclusions.map((entry) => entry.label)).not.toContain(
      "Allergie : Arachides",
    );
    expect(after.safety.exclusions.map((entry) => entry.label)).toEqual(
      expect.arrayContaining([
        "Allergie : Céréales contenant du gluten",
        "Allergie : Arachides",
        "Intolérance : Lactose",
      ]),
    );
    expect(after.frame.diet.key).toBe("vegan");
    expect(after.protocolVersion).toEqual(before.protocolVersion);
    // Nothing else moved.
    expect(after.frame.recommendations).toEqual(before.frame.recommendations);
    expect(after.parameters).toEqual(before.parameters);
    expect(after.optimisation).toEqual(before.optimisation);
  });

  it("changes nothing else without a new version", () => {
    const first = resolveProtocol(input());
    // A working copy that changed is not in `validated`: the resolver has no
    // way to read it. The same version gives the same value.
    const second = resolveProtocol(input());

    expect(second).toEqual(first);
  });

  it("shows a change of the validated content after the next version", () => {
    const next = versionOf(
      {
        ...fullSnapshot,
        recommendations: [
          {
            id: "00000000-0000-4000-8000-000000000301",
            category: "nutrition",
            title: "Boire de l'eau",
            detail: "",
            position: 0,
          },
        ],
      },
      3,
    );

    const value = resolveProtocol(input({ validated: next }));

    expect(value.protocolVersion?.number).toBe(3);
    expect(value.frame.recommendations).toEqual([
      { title: "Boire de l'eau", detail: "" },
    ]);
  });
});

describe("resolveProtocol — the energy is the validated calorie target (REM-212)", () => {
  it("is the validated value, in kcal", () => {
    expect(resolveProtocol(input()).parameters.energyKcal).toBe(1900);
  });

  it("is empty when no calorie target is validated", () => {
    const value = resolveProtocol(
      input({
        validated: versionOf({
          ...fullSnapshot,
          calculations: fullSnapshot.calculations.filter(
            (row) => row.kind !== "energy",
          ),
        }),
      }),
    );

    expect(value.parameters.energyKcal).toBeNull();
    // The protein target is not affected.
    expect(value.parameters.proteinGrams).toBe(90);
  });

  it("is empty for a target of zero", () => {
    const value = resolveProtocol(
      input({
        validated: versionOf({
          ...fullSnapshot,
          calculations: fullSnapshot.calculations.map((row) =>
            row.kind === "energy" ? { ...row, value: 0 } : row,
          ),
        }),
      }),
    );

    expect(value.parameters.energyKcal).toBeNull();
  });

  it("never carries an estimate: the snapshot has no row without a validated value", () => {
    const value = resolveProtocol(
      input({ validated: versionOf({ ...fullSnapshot, calculations: [] }) }),
    );

    expect(value.parameters.energyKcal).toBeNull();
    expect(value.parameters.proteinGrams).toBeNull();
  });
});

describe("resolveProtocol — a breakdown that needs a decision (REM-212)", () => {
  const split = (
    mode: "required" | "practitioner" | "none",
    decision: "applied" | "not_applied" | null,
  ): ProtocolSnapshot => ({
    ...fullSnapshot,
    macroSplit: {
      mode,
      decision,
      carbohydratePct: 45,
      fatPct: 30,
      proteinPct: 25,
      orientation: null,
    },
  });
  const breakdownOf = (snapshot: ProtocolSnapshot) =>
    resolveProtocol(input({ validated: versionOf(snapshot) })).parameters
      .breakdown;

  it.each([["required"], ["practitioner"]] as const)(
    "is absent for a row of the mode %s with no decision",
    (mode) => {
      expect(breakdownOf(split(mode, null))).toBeNull();
    },
  );

  it.each([["required"], ["practitioner"]] as const)(
    "is absent for a row of the mode %s that the practitioner did not apply",
    (mode) => {
      expect(breakdownOf(split(mode, "not_applied"))).toBeNull();
    },
  );

  it.each([["required"], ["practitioner"]] as const)(
    "is there for a row of the mode %s that the practitioner applied",
    (mode) => {
      expect(breakdownOf(split(mode, "applied"))).toMatchObject({
        mode,
        proteinPct: 25,
      });
    },
  );

  it("is the working value for the mode none, with no decision", () => {
    expect(breakdownOf(split("none", null))).toMatchObject({ mode: "none" });
  });

  it("is absent when the practitioner validated no breakdown", () => {
    const without: ProtocolSnapshot = { ...fullSnapshot };
    delete without.macroSplit;

    expect(breakdownOf(without)).toBeNull();
  });
});

describe("resolveProtocol — the precedence of a food term (REM-212)", () => {
  const resolvedOf = (
    directives: Parameters<typeof withDirectives>[0],
  ) => resolveProtocol(input({ validated: versionOf(withDirectives(directives)) }));

  it("resolves a term that is a favour and a limit in favour of the limit", () => {
    const value = resolvedOf([
      ["favour", "sucre"],
      ["limit", "sucre", "reduce"],
    ]);

    expect(value.optimisation.favours).toEqual([]);
    expect(value.frame.limits).toEqual([
      { term: "sucre", status: "resolved", level: "reduce" },
    ]);
    expect(value.overridden).toEqual([
      { term: "sucre", kind: "favour", by: "limit" },
    ]);
  });

  it("reads « Sucre » and « sucres » as the same term", () => {
    const value = resolvedOf([
      ["favour", "Sucres"],
      ["limit", "sucre", "rare"],
    ]);

    expect(value.optimisation.favours).toEqual([]);
    expect(value.overridden).toEqual([
      { term: "Sucres", kind: "favour", by: "limit" },
    ]);
  });

  it("lets a limit on a family remove the favour of a food of the family", () => {
    const value = resolvedOf([
      ["favour", "saumon"],
      ["limit", "poisson", "reduce"],
    ]);

    expect(value.optimisation.favours).toEqual([]);
    expect(value.overridden).toContainEqual({
      term: "saumon",
      kind: "favour",
      by: "limit",
    });
  });

  it("lets an eviction win over a limit", () => {
    const value = resolvedOf([
      ["limit", "kiwi", "reduce"],
      ["exclude", "kiwi"],
    ]);

    expect(value.frame.limits).toEqual([]);
    expect(value.overridden).toEqual([
      { term: "kiwi", kind: "limit", by: "eviction" },
    ]);
    // The eviction stays in level 1.
    expect(value.safety.exclusions.at(-1)?.label).toBe(
      "Éviction totale demandée par le praticien : kiwi",
    );
  });

  it("lets an eviction win over a favour, and over a favour that a limit holds too", () => {
    const value = resolvedOf([
      ["favour", "kiwi"],
      ["limit", "kiwi", "rare"],
      ["exclude", "kiwi"],
    ]);

    expect(value.optimisation.favours).toEqual([]);
    expect(value.frame.limits).toEqual([]);
    expect(value.overridden).toEqual(
      expect.arrayContaining([
        { term: "kiwi", kind: "limit", by: "eviction" },
        { term: "kiwi", kind: "favour", by: "eviction" },
      ]),
    );
  });

  it("lets an eviction of a family win over the favour of a food of the family", () => {
    const value = resolvedOf([
      ["favour", "fromage"],
      ["exclude", "produits laitiers"],
    ]);

    expect(value.optimisation.favours).toEqual([]);
    expect(value.overridden).toEqual([
      { term: "fromage", kind: "favour", by: "eviction" },
    ]);
  });

  it("keeps a broad limit when a narrow eviction is in the same family, and drops the favour that the limit holds (S1)", () => {
    const value = resolvedOf([
      ["limit", "produits laitiers", "reduce"],
      ["exclude", "fromage"],
      ["favour", "yaourt"],
    ]);

    // The eviction of « fromage » does not cover « produits laitiers ».
    expect(value.frame.limits).toEqual([
      { term: "produits laitiers", status: "resolved", level: "reduce" },
    ]);
    // « yaourt » is a dairy product: the limit holds it, so it is not favoured.
    expect(value.optimisation.favours).toEqual([]);
    expect(value.overridden).toEqual([
      { term: "yaourt", kind: "favour", by: "limit" },
    ]);
    expect(value.safety.exclusions.at(-1)?.label).toBe(
      "Éviction totale demandée par le praticien : fromage",
    );
  });

  it("removes a narrow limit when a broad eviction covers it (S1, the reverse)", () => {
    const value = resolvedOf([
      ["exclude", "produits laitiers"],
      ["limit", "fromage", "reduce"],
    ]);

    expect(value.frame.limits).toEqual([]);
    expect(value.overridden).toEqual([
      { term: "fromage", kind: "limit", by: "eviction" },
    ]);
  });

  it("keeps a broad favour when a narrow eviction is in the same family: the eviction does not cover it (S1)", () => {
    const value = resolvedOf([
      ["favour", "produits laitiers"],
      ["exclude", "fromage"],
    ]);

    expect(value.optimisation.favours).toEqual([
      { term: "produits laitiers", status: "resolved" },
    ]);
    expect(value.overridden).toEqual([]);
  });

  it("compares a favour with a limit that an eviction removed", () => {
    const value = resolvedOf([
      ["exclude", "produits laitiers"],
      ["limit", "fromage", "reduce"],
      ["favour", "fromage frais"],
    ]);

    // The eviction covers the favour too: it is the stronger reason.
    expect(value.optimisation.favours).toEqual([]);
    expect(value.overridden).toContainEqual({
      term: "fromage frais",
      kind: "favour",
      by: "eviction",
    });
  });

  it("keeps a favour that no stronger term holds", () => {
    const value = resolvedOf([
      ["favour", "saumon"],
      ["limit", "sucre", "reduce"],
      ["exclude", "kiwi"],
    ]);

    expect(value.optimisation.favours).toEqual([
      { term: "saumon", status: "resolved" },
    ]);
    expect(value.overridden).toEqual([]);
  });

  it("marks a term that REMI did not read as unknown, never as resolved", () => {
    const value = resolvedOf([
      ["favour", "légumineuses"],
      ["limit", "zorglub", "rare"],
      ["favour", "saumon"],
    ]);

    expect(value.optimisation.favours).toEqual([
      { term: "légumineuses", status: "unknown" },
      { term: "saumon", status: "resolved" },
    ]);
    expect(value.frame.limits).toEqual([
      { term: "zorglub", status: "unknown", level: "rare" },
    ]);
  });
});

describe("resolveProtocol — a preference that an allergy contradicts (Q7)", () => {
  const peanutAllergy: PatientSafetyData = {
    ...glutenAllergy,
    allergens: [
      ...glutenAllergy.allergens,
      { kind: "allergy", key: "peanuts", subKey: null, otherText: null },
    ],
  };

  it("ignores the preference, and lists it", () => {
    const value = resolveProtocol(
      input({
        safety: peanutAllergy,
        preferences: { ...noPreferences, tastes: ["arachides", "le curry"] },
      }),
    );

    expect(value.preferences.tastes).toEqual(["le curry"]);
    expect(value.preferences.ignored).toEqual([
      { text: "arachides", reason: "conflicts_with_allergy" },
    ]);
  });

  it("ignores a preference that a total eviction holds", () => {
    const value = resolveProtocol(
      input({ preferences: { ...noPreferences, tastes: ["kiwi", "le curry"] } }),
    );

    expect(value.preferences.tastes).toEqual(["le curry"]);
    expect(value.preferences.ignored).toHaveLength(1);
  });

  it("keeps a preference that only the diet refuses: the diet is level 2", () => {
    const value = resolveProtocol(
      input({
        safety: { ...glutenAllergy, diet: "vegetarian" },
        preferences: { ...noPreferences, tastes: ["poulet"] },
      }),
    );

    expect(value.preferences.tastes).toEqual(["poulet"]);
    expect(value.preferences.ignored).toEqual([]);
  });
});

describe("resolveProtocol — the text of the patient and the journal", () => {
  it("marks the « Autre » allergy text as a text of the patient", () => {
    const value = resolveProtocol(
      input({
        safety: {
          ...glutenAllergy,
          allergens: [
            { kind: "allergy", key: "other", subKey: null, otherText: "SECRET-OTHER" },
          ],
        },
        dietNote: "SECRET-NOTE",
      }),
    );

    expect(value.safety.exclusions[0]).toMatchObject({ freeText: true });
    expect(value.frame.diet.note).toBe("SECRET-NOTE");
    const kept = JSON.stringify(redactResolvedProtocol(value));
    expect(kept).not.toContain("SECRET-OTHER");
    expect(kept).not.toContain("SECRET-NOTE");
  });
});

describe("resolveProtocol — the evictions of the working copy, the stricter set (Q8)", () => {
  const live = (
    term: string,
    period: { startsOn: string | null; endsOn: string | null } = {
      startsOn: null,
      endsOn: null,
    },
  ) => ({ term, ...period });

  const evictionsOf = (value: ReturnType<typeof resolveProtocol>) =>
    value.safety.exclusions
      .filter((entry) => entry.kind === "eviction")
      .map((entry) => [entry.label, entry.source]);

  it("has a live eviction with no validated version, so the prompt never says that no exclusion is declared", () => {
    const value = resolveProtocol(
      input({
        validated: null,
        safety: { ...glutenAllergy, evictions: [live("kiwi")] },
      }),
    );

    expect(evictionsOf(value)).toEqual([
      ["Éviction totale demandée par le praticien : kiwi", "live"],
    ]);
    expect(value.protocolVersion).toBeNull();
  });

  it("has a live eviction that the validated version does not have, next to the validated ones", () => {
    const value = resolveProtocol(
      input({ safety: { ...glutenAllergy, evictions: [live("porc")] } }),
    );

    expect(evictionsOf(value)).toEqual([
      ["Éviction totale demandée par le praticien : kiwi", "validated"],
      ["Éviction totale demandée par le praticien : porc", "live"],
    ]);
  });

  it("lists once an eviction that the version has and the working copy has with the same period", () => {
    const value = resolveProtocol(
      input({ safety: { ...glutenAllergy, evictions: [live("Kiwi")] } }),
    );

    expect(evictionsOf(value)).toEqual([
      ["Éviction totale demandée par le praticien : kiwi", "validated"],
    ]);
  });

  it("lists both when the working copy changed the period of an eviction: the two apply", () => {
    const value = resolveProtocol(
      input({
        safety: {
          ...glutenAllergy,
          evictions: [live("kiwi", { startsOn: "2026-12-01", endsOn: "2026-12-31" })],
        },
      }),
    );

    expect(evictionsOf(value)).toEqual([
      ["Éviction totale demandée par le praticien : kiwi", "validated"],
      ["Éviction totale demandée par le praticien : kiwi", "live"],
    ]);
    expect(value.safety.exclusions.at(-1)).toMatchObject({
      durable: false,
      startsOn: "2026-12-01",
      endsOn: "2026-12-31",
    });
  });

  it("lets a live eviction remove a favour that it covers, marked as live", () => {
    const value = resolveProtocol(
      input({
        validated: versionOf(
          withDirectives([
            ["favour", "fromage"],
            ["limit", "yaourt", "reduce"],
          ]),
        ),
        safety: { ...glutenAllergy, evictions: [live("produits laitiers")] },
      }),
    );

    expect(value.optimisation.favours).toEqual([]);
    expect(value.frame.limits).toEqual([]);
    expect(value.overridden).toEqual(
      expect.arrayContaining([
        { term: "fromage", kind: "favour", by: "live-eviction" },
        { term: "yaourt", kind: "limit", by: "live-eviction" },
      ]),
    );
  });

  it("changes nothing else of the validated content", () => {
    const base = resolveProtocol(input());
    const withLive = resolveProtocol(
      input({ safety: { ...glutenAllergy, evictions: [live("porc")] } }),
    );

    expect(withLive.frame).toEqual(base.frame);
    expect(withLive.parameters).toEqual(base.parameters);
    expect(withLive.optimisation).toEqual(base.optimisation);
    expect(withLive.transversal).toEqual(base.transversal);
  });

  it("ignores a taste that a live eviction holds", () => {
    const value = resolveProtocol(
      input({
        safety: { ...glutenAllergy, evictions: [live("avocat")] },
        preferences: { ...noPreferences, tastes: ["avocat", "le curry"] },
      }),
    );

    expect(value.preferences.tastes).toEqual(["le curry"]);
  });
});

describe("protocolChecks", () => {
  const checksOf = (overrides: Partial<ResolveProtocolInput> = {}) => {
    const given = input(overrides);
    return protocolChecks(given, resolveProtocol(given));
  };

  it("reports each check of the contract, in its order", () => {
    expect(checksOf().map((check) => check.id)).toEqual([...PROTOCOL_CHECKS]);
  });

  it("passes for a validated version, and counts the terms that REMI did not read", () => {
    const checks = checksOf();

    expect(checks.every((check) => check.result === "pass")).toBe(true);
    expect(checks.find((check) => check.id === "terms-resolved")?.reason).toBe(
      "unknown_terms:1",
    );
  });

  it("passes with no validated version", () => {
    expect(
      checksOf({ validated: null }).every((check) => check.result === "pass"),
    ).toBe(true);
  });

  it("fails snapshot-parses for a stored version that is not a snapshot", () => {
    const broken = versionOf({
      ...emptySnapshot,
      schemaVersion: 2 as unknown as 1,
    });

    const checks = checksOf({ validated: broken });

    expect(checks.find((check) => check.id === "snapshot-parses")).toEqual({
      id: "snapshot-parses",
      result: "fail",
      reason: "snapshot_invalid",
    });
  });

  it("fails no-estimate for a target that no validated row has", () => {
    const given = input();
    const output = resolveProtocol(given);
    output.parameters.energyKcal = 2500;

    const check = protocolChecks(given, output).find(
      (entry) => entry.id === "no-estimate",
    );

    expect(check).toEqual({
      id: "no-estimate",
      result: "fail",
      reason: "target_not_validated",
    });
  });

  it("fails no-estimate for a protein target with no validated row, and passes an empty target", () => {
    const given = input({
      validated: versionOf({ ...fullSnapshot, calculations: [] }),
    });
    const empty = resolveProtocol(given);
    const tampered = resolveProtocol(given);
    tampered.parameters.proteinGrams = 80;

    const result = (output: typeof empty) =>
      protocolChecks(given, output).find((entry) => entry.id === "no-estimate")
        ?.result;
    expect(result(empty)).toBe("pass");
    expect(result(tampered)).toBe("fail");
  });

  it("fails terms-resolved for a term of the version that the output lost", () => {
    const given = input();
    const output = resolveProtocol(given);
    output.optimisation.favours = [];

    const check = protocolChecks(given, output).find(
      (entry) => entry.id === "terms-resolved",
    );

    expect(check).toEqual({
      id: "terms-resolved",
      result: "fail",
      reason: "term_lost:1",
    });
  });

  it("passes terms-resolved for a term that a stronger term removed", () => {
    const given = input({
      validated: versionOf(
        withDirectives([
          ["favour", "fromage"],
          ["exclude", "produits laitiers"],
        ]),
      ),
    });

    const check = protocolChecks(given, resolveProtocol(given)).find(
      (entry) => entry.id === "terms-resolved",
    );

    expect(check?.result).toBe("pass");
  });
});
