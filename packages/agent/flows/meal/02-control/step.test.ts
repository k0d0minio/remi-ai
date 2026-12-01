import { describe, expect, it } from "vitest";

import { improvementStatuses, mealControl, mealControlSchema } from "./step";

describe("mealControl", () => {
  it("is a step of the kind code, validated by the gate alone", () => {
    expect(mealControl.contract).toMatchObject({
      kind: "code",
      validatedBy: "automatic",
      onFailure: "skip-item",
    });
  });

  it("has a check for the gate, for the basis and for the refused food", () => {
    expect(mealControl.contract.checks).toEqual(
      expect.arrayContaining([
        "improvement-passes-gate",
        "improvement-has-basis",
        "improvement-is-new",
      ]),
    );
  });
});

describe("mealControlSchema", () => {
  it("accepts an answer with a shown improvement", () => {
    expect(
      mealControlSchema.safeParse({
        status: "answered",
        toCheck: [],
        goodPoints: ["Bien."],
        improvement: {
          status: "shown",
          kind: "add",
          food: "courgette",
          replaces: null,
          explanation: null,
          basis: "Un légume à chaque repas",
        },
      }).success,
    ).toBe(true);
  });

  it("refuses a status that the page does not know", () => {
    expect(improvementStatuses).not.toContain("maybe");
    expect(
      mealControlSchema.safeParse({
        status: "answered",
        toCheck: [],
        goodPoints: [],
        improvement: {
          status: "maybe",
          kind: null,
          food: null,
          replaces: null,
          explanation: null,
          basis: null,
        },
      }).success,
    ).toBe(false);
  });
});
