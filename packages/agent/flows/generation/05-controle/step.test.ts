import { describe, expect, it } from "vitest";

import {
  recipeCheckIds,
  recipeCheckSchema,
  recipeCheckStep,
  type RecipeCheck,
} from "./step";

const refused: RecipeCheck = {
  date: "2026-12-01",
  status: "refused",
  recipes: [
    {
      status: "refused",
      reasons: [
        { check: "ingredients-allowed", code: "not-allowed", place: "ingredient", index: 2 },
      ],
    },
  ],
  day: { status: "accepted", reasons: [] },
};

describe("generation/05-controle", () => {
  it("is a code step that the caller tries again one time", () => {
    expect(recipeCheckStep.contract.kind).toBe("code");
    expect(recipeCheckStep.contract.onFailure).toBe("retry-once");
  });

  it("names each check of the code in its contract, the gate last", () => {
    expect([...recipeCheckStep.contract.checks].sort()).toEqual(
      [...recipeCheckIds].sort(),
    );
    expect(recipeCheckIds.at(-1)).toBe("gate-passes");
  });

  it("accepts a refusal with its reasons", () => {
    expect(recipeCheckSchema.parse(refused)).toEqual(refused);
  });

  it("refuses a reason that is a free text", () => {
    const withText = {
      ...refused,
      recipes: [
        {
          status: "refused",
          reasons: [
            { check: "no-diet-words", code: "maigrir", place: "title", index: null },
          ],
        },
      ],
    };

    expect(recipeCheckSchema.safeParse(withText).success).toBe(false);
  });
});
