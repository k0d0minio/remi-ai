import { describe, expect, it } from "vitest";
import type { RecipeChoiceSlot } from "@remi/agent";

import { checkChoice, choiceCheckChecks, CHOICE_CHECKS } from "./choice";

const marks = { favour: null, limit: null, season: false, guideline: null };

const slots: RecipeChoiceSlot[] = [
  {
    key: "legumineuse",
    label: "Légumineuse",
    required: true,
    options: [{ code: "20532", name: "Pois chiche", marks }],
  },
  {
    key: "herbes",
    label: "Herbes",
    required: false,
    options: [{ code: "11014", name: "Persil", marks }],
  },
];

const good = {
  reply: { foods: { legumineuse: "20532", herbes: null }, profile: "mediterraneen" },
  slots,
  profiles: ["mediterraneen"],
};

describe("checkChoice (generation/03-controle-choix)", () => {
  it("accepts a choice of options of each slot", () => {
    expect(checkChoice(good)).toEqual({ status: "accepted", reasons: [] });
  });

  it("refuses a code that is not an option of its slot (AC 1)", () => {
    const output = checkChoice({
      ...good,
      reply: { ...good.reply, foods: { legumineuse: "11014", herbes: null } },
    });
    expect(output.status).toBe("refused");
    expect(output.reasons).toEqual([
      { check: "codes-allowed", code: "code-not-an-option", slot: "legumineuse" },
    ]);
  });

  it("refuses an unknown slot, an empty required slot and another profile", () => {
    const output = checkChoice({
      ...good,
      reply: { foods: { proteine: "20532", herbes: null }, profile: "curry" },
    });
    expect(output.reasons.map((reason) => reason.code)).toEqual([
      "unknown-slot",
      "required-slot-empty",
      "profile-not-permitted",
    ]);
  });

  it("gives one result for each check of the contract, as codes", () => {
    const checks = choiceCheckChecks(
      checkChoice({ ...good, reply: { ...good.reply, profile: "curry" } }),
    );
    expect(checks.map((check) => check.id)).toEqual([...CHOICE_CHECKS]);
    expect(checks.find((check) => check.id === "profile-permitted")).toEqual({
      id: "profile-permitted",
      result: "fail",
      reason: "profile-not-permitted",
    });
  });
});
