import { describe, expect, it } from "vitest";
import {
  cookingLevelOf,
  noCookingAnswers,
  resolveCookingProfile,
  type CookingSkillAnswers,
} from "./cooking-profile";

const answers = (
  saute: boolean | null,
  rawProtein: boolean | null,
  sauce: boolean | null,
): CookingSkillAnswers => ({ saute, rawProtein, sauce });

describe("the level from the three answers (REM-199 Q2)", () => {
  it("gives level 1 for no « Oui »", () => {
    expect(cookingLevelOf(answers(false, false, false))).toBe(1);
    expect(cookingLevelOf(noCookingAnswers)).toBe(1);
  });

  it("gives level 1 for one « Oui »", () => {
    expect(cookingLevelOf(answers(true, false, null))).toBe(1);
    expect(cookingLevelOf(answers(null, null, true))).toBe(1);
  });

  it("gives level 2 for two « Oui »", () => {
    expect(cookingLevelOf(answers(true, true, false))).toBe(2);
    expect(cookingLevelOf(answers(true, null, true))).toBe(2);
  });

  it("gives level 3 for three « Oui »", () => {
    expect(cookingLevelOf(answers(true, true, true))).toBe(3);
  });
});

describe("the reader of generation", () => {
  it("gives level 1, the basic equipment and no cuisine with no answer", () => {
    expect(
      resolveCookingProfile({
        answers: noCookingAnswers,
        equipment: [],
        cuisines: [],
      }),
    ).toEqual({
      level: 1,
      levelIsDefault: true,
      equipment: ["oven", "hob"],
      equipmentIsDefault: true,
      cuisines: [],
    });
  });

  it("gives the equipment that the patient ticked, in the order of the list", () => {
    const resolved = resolveCookingProfile({
      answers: answers(true, true, null),
      equipment: ["steamer", "microwave", "microwave"],
      cuisines: ["asian", "mediterranean"],
    });
    expect(resolved.level).toBe(2);
    expect(resolved.levelIsDefault).toBe(false);
    expect(resolved.equipment).toEqual(["microwave", "steamer"]);
    expect(resolved.equipmentIsDefault).toBe(false);
    expect(resolved.cuisines).toEqual(["mediterranean", "asian"]);
  });

  it("does not add the basic equipment to a ticked list", () => {
    const resolved = resolveCookingProfile({
      answers: noCookingAnswers,
      equipment: ["microwave"],
      cuisines: [],
    });
    expect(resolved.equipment).toEqual(["microwave"]);
  });
});
