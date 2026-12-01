import { describe, expect, it } from "vitest";

import {
  allowedFoodsSchema,
  allowedFoodsStep,
  summariseAllowedFoods,
  type AllowedFoods,
} from "./step";

const list: AllowedFoods = {
  date: "2026-12-01",
  status: "listed",
  blockers: [],
  allowed: [
    {
      code: "20009",
      name: "Poireau, cru",
      marks: { favour: null, limit: null, season: true, guideline: null },
    },
  ],
  removed: [
    {
      code: "13028",
      name: "Kiwi, pulpe et graines, cru",
      reasons: [{ source: "allergy", rule: "other: PATIENT-SECRET", pastEnd: false }],
      unknowns: [],
    },
  ],
};

describe("generation/01-aliments-permis", () => {
  it("is a code step", () => {
    expect(allowedFoodsStep.contract.kind).toBe("code");
  });

  it("accepts a list", () => {
    expect(allowedFoodsSchema.parse(list)).toEqual(list);
  });

  it("keeps the counts only in a summary, never a reason", () => {
    const summary = summariseAllowedFoods(list);

    expect(summary).toEqual({
      date: "2026-12-01",
      status: "listed",
      blockers: 0,
      allowed: 1,
      removed: 1,
    });
    expect(JSON.stringify(summary)).not.toContain("PATIENT-SECRET");
  });
});
