import { describe, expect, it } from "vitest";

import { choiceCheckIds, choiceCheckSchema, choiceCheckStep } from "./step";

describe("generation/03-controle-choix", () => {
  it("is a code step whose checks are the ids of this file", () => {
    expect(choiceCheckStep.contract.kind).toBe("code");
    expect(choiceCheckStep.contract.checks).toEqual([...choiceCheckIds]);
  });

  it("holds a reason as a code, never a text", () => {
    expect(
      choiceCheckSchema.safeParse({
        status: "refused",
        reasons: [{ check: "codes-allowed", code: "code-not-an-option", slot: "legumes" }],
      }).success,
    ).toBe(true);
    expect(
      choiceCheckSchema.safeParse({
        status: "refused",
        reasons: [{ check: "codes-allowed", code: "pois chiches", slot: null }],
      }).success,
    ).toBe(false);
  });
});
