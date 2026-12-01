import { describe, expect, it } from "vitest";

import {
  REDACTED_TEXT,
  RESOLVED_PROTOCOL_SCHEMA_VERSION,
  redactResolvedProtocol,
  resolveProtocolStep,
  resolvedProtocolSchema,
  type ResolvedProtocol,
} from "./step";

/** A resolved protocol with a value at each level and a text of the patient. */
const protocol = (): ResolvedProtocol => ({
  schemaVersion: RESOLVED_PROTOCOL_SCHEMA_VERSION,
  date: "2026-11-30",
  protocolVersion: { number: 3, validatedAt: "2026-11-20T10:00:00.000Z" },
  safety: {
    exclusions: [
      {
        kind: "allergy",
        label: "Allergie : Gluten",
        freeText: false,
        source: "patient",
        startsOn: null,
        endsOn: null,
        durable: false,
      },
      {
        kind: "allergy",
        label: "Allergie : PATIENT-SECRET sauce",
        freeText: true,
        source: "patient",
        startsOn: null,
        endsOn: null,
        durable: false,
      },
    ],
    unanswered: false,
    riskProfile: { flags: [], reviewChoice: null },
    contraindications: [],
  },
  frame: {
    diet: { key: "other", label: "Autre", note: "PATIENT-SECRET note" },
    instruction: "Priorité aux légumes.",
    recommendations: [{ title: "Un légume à chaque repas", detail: "" }],
    limits: [{ term: "sucre", status: "unknown", level: "reduce" }],
    meals: [{ slot: "breakfast", state: "on" }],
    fasting: "none",
  },
  parameters: {
    energyKcal: 1900,
    proteinGrams: 90,
    breakdown: null,
    mealOrientations: [{ slot: "breakfast", orientation: "protein_fat" }],
  },
  optimisation: {
    mainGoal: { title: "Plus d'énergie", detail: "" },
    secondaryGoals: [],
    favours: [{ term: "légumineuses", status: "unknown" }],
  },
  preferences: {
    cookingLevel: null,
    equipment: [],
    cuisines: [],
    tastes: ["PATIENT-SECRET goût"],
    ignored: [{ text: "PATIENT-SECRET arachide", reason: "conflicts_with_allergy" }],
  },
  transversal: { supplements: [], lifestyleAdvice: [] },
  overridden: [],
});

describe("resolvedProtocolSchema", () => {
  it("accepts a resolved protocol with the five levels and the transversal items", () => {
    expect(resolvedProtocolSchema.safeParse(protocol()).success).toBe(true);
  });

  it("refuses a value of another version of the shape", () => {
    expect(
      resolvedProtocolSchema.safeParse({ ...protocol(), schemaVersion: 2 })
        .success,
    ).toBe(false);
  });

  it("refuses a food term with a status that is not resolved or unknown", () => {
    const value = protocol();
    value.optimisation.favours = [
      { term: "riz", status: "safe" as "resolved" },
    ];

    expect(resolvedProtocolSchema.safeParse(value).success).toBe(false);
  });
});

describe("resolveProtocolStep", () => {
  it("is a step of the kind code, validated by the practitioner, with four checks", () => {
    expect(resolveProtocolStep.contract).toMatchObject({
      kind: "code",
      validatedBy: "practitioner",
      onFailure: "stop",
      checks: [
        "snapshot-parses",
        "validated-only",
        "no-estimate",
        "terms-resolved",
      ],
    });
  });
});

describe("redactResolvedProtocol", () => {
  it("replaces each text of the patient and keeps the structure", () => {
    const redacted = redactResolvedProtocol(protocol());

    expect(JSON.stringify(redacted)).not.toContain("PATIENT-SECRET");
    expect(redacted.safety.exclusions.map((entry) => entry.label)).toEqual([
      "Allergie : Gluten",
      REDACTED_TEXT,
    ]);
    expect(redacted.frame.diet.note).toBe(REDACTED_TEXT);
    expect(redacted.preferences.tastes).toEqual([REDACTED_TEXT]);
    expect(redacted.preferences.ignored).toHaveLength(1);
    expect(resolvedProtocolSchema.safeParse(redacted).success).toBe(true);
  });

  it("keeps the texts of the practitioner", () => {
    const redacted = redactResolvedProtocol(protocol());

    expect(redacted.frame.instruction).toBe("Priorité aux légumes.");
    expect(redacted.optimisation.favours[0]?.term).toBe("légumineuses");
  });

  it("keeps a null note null", () => {
    const value = protocol();
    value.frame.diet.note = null;

    expect(redactResolvedProtocol(value).frame.diet.note).toBeNull();
  });
});
