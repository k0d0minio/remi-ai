import { describe, expect, it } from "vitest";

import { itemAnswerSchema, normalizedMealSchema, review } from "./step";

describe("the step saisie/05-relire", () => {
  it("is a person step that the patient validates", () => {
    expect(review.contract).toMatchObject({
      kind: "person",
      checks: ["choices-offered", "patient-confirmed"],
      validatedBy: "patient",
      onFailure: "ask-patient",
    });
  });

  it("refuses an answer that is not keep, food or remove", () => {
    expect(
      itemAnswerSchema.safeParse({ ref: "I1", action: "link", food: "x" })
        .success,
    ).toBe(false);
  });

  it("holds a confirmed meal with an unknown item", () => {
    expect(
      normalizedMealSchema.safeParse({
        items: [
          {
            written: "croque",
            quantity: "2",
            dish: true,
            food: { id: "lex:croque monsieur", name: "croque-monsieur" },
          },
          { written: "zwanzeke", quantity: null, dish: false, food: null },
        ],
      }).success,
    ).toBe(true);
  });
});
