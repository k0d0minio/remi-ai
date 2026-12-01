import { describe, expect, it } from "vitest";
import { flavourProfiles } from "./flavour-profiles";
import {
  skeletonDataProblems,
  skeletonLevels,
  skeletonProblems,
  stepSlotKeys,
  variantEquipment,
} from "./integrity";
import type { Skeleton } from "./schema";
import { skeletons } from "./skeletons";
import { techniques } from "./techniques";

const base = skeletons[0] as Skeleton;

/** A copy of the first skeleton with one change. */
const changed = (change: (skeleton: Skeleton) => void): Skeleton => {
  const copy = structuredClone(base) as Skeleton;
  change(copy);
  return copy;
};

const checksOf = (skeleton: unknown) =>
  skeletonProblems(skeleton, techniques, flavourProfiles).map(
    ({ check }) => check,
  );

describe("the skeleton data of REM-193", () => {
  it("has no integrity problem", () => {
    expect(
      skeletonDataProblems({
        skeletons,
        techniques,
        profiles: flavourProfiles,
      }),
    ).toEqual([]);
  });

  it("has the three skeletons that Jamie chose (Q2)", () => {
    expect(skeletons.map(({ key }) => key)).toEqual([
      "poelee_legumineuse_cereale",
      "soupe_repas",
      "omelette_frittata",
    ]);
  });

  it("gives each skeleton its steps for each level that it permits", () => {
    for (const skeleton of skeletons) {
      const levels = skeletonLevels(skeleton);
      expect(levels.length).toBeGreaterThan(0);
      for (const variant of skeleton.variants) {
        expect(variant.steps.length).toBeGreaterThan(0);
      }
      expect(skeleton.notForBeginners).toBe(!levels.includes(1));
    }
  });

  it("has Belgian, French, Mediterranean and three mild world profiles", () => {
    expect(flavourProfiles.map(({ key }) => key)).toEqual([
      "belge_quotidien",
      "francais_quotidien",
      "mediterraneen",
      "inde_doux",
      "mexique_doux",
      "asie_doux",
    ]);
  });

  it("gives each level of technique at least one row", () => {
    expect(new Set(techniques.map(({ level }) => level))).toEqual(
      new Set([1, 2, 3]),
    );
  });
});

describe("skeletonProblems", () => {
  it("reads the slot names of a step text", () => {
    expect(stepSlotKeys("Ajouter {legumes} et {aromates}.")).toEqual([
      "legumes",
      "aromates",
    ]);
  });

  it("refuses a value that the schema refuses", () => {
    expect(checksOf({ key: "x" })).toEqual(["schema"]);
  });

  it("refuses a range of grams whose minimum is above its maximum", () => {
    expect(
      checksOf(
        changed((skeleton) => {
          const slot = skeleton.slots[0];
          if (slot) {
            slot.minGrams = 300;
          }
        }),
      ),
    ).toContain("grams-range");
  });

  it("refuses a ratio that names a slot the skeleton does not have", () => {
    expect(
      checksOf(
        changed((skeleton) => {
          skeleton.ratios.push({
            slot: "sauce",
            per: "legumes",
            min: 1,
            max: 2,
            note: "Un rapport d'essai.",
          });
        }),
      ),
    ).toContain("ratio-slot");
  });

  it("refuses a ratio whose minimum is above its maximum", () => {
    expect(
      checksOf(
        changed((skeleton) => {
          const ratio = skeleton.ratios[0];
          if (ratio) {
            ratio.min = 3;
          }
        }),
      ),
    ).toContain("ratio-range");
  });

  it("refuses a step that names a slot the skeleton does not have", () => {
    expect(
      checksOf(
        changed((skeleton) => {
          skeleton.variants[0]?.steps.push({
            text: "Ajouter {sauce}.",
            technique: "assemble",
            minutes: null,
            temperatureC: null,
          });
        }),
      ),
    ).toContain("step-slot");
  });

  it("refuses a technique that the table does not have", () => {
    expect(
      checksOf(
        changed((skeleton) => {
          const step = skeleton.variants[0]?.steps[0];
          if (step) {
            step.technique = "flamber";
          }
        }),
      ),
    ).toContain("unknown-technique");
  });

  it("refuses a profile that the table does not have", () => {
    expect(
      checksOf(
        changed((skeleton) => {
          skeleton.profiles.push("thai_piquant");
        }),
      ),
    ).toContain("unknown-profile");
  });

  it("refuses a step of a level lower than its technique", () => {
    expect(
      checksOf(
        changed((skeleton) => {
          const step = skeleton.variants[0]?.steps[0];
          if (step) {
            step.technique = "emulsion";
          }
        }),
      ),
    ).toContain("step-above-level");
  });

  it("refuses a level declared twice", () => {
    expect(
      checksOf(
        changed((skeleton) => {
          const variant = skeleton.variants[1];
          if (variant) {
            variant.level = 3;
          }
        }),
      ),
    ).toContain("duplicate-level");
  });

  it("refuses a required slot that a level never uses", () => {
    expect(
      checksOf(
        changed((skeleton) => {
          const slot = skeleton.slots.find(({ key }) => key === "aromates");
          if (slot) {
            slot.required = true;
          }
          // Level 1 names {aromates}; take it out of that level.
          const variant = skeleton.variants[0];
          if (variant) {
            variant.steps = variant.steps.map((step) => ({
              ...step,
              text: step.text.replace(" et {aromates}", ""),
            }));
          }
        }),
      ),
    ).toContain("required-slot-unused");
  });

  it("refuses a meal that is not a meal of the day", () => {
    expect(
      checksOf(
        changed((skeleton) => {
          (skeleton.meals as string[]).push("brunch");
        }),
      ),
    ).toEqual(["schema"]);
  });

  it("asks a skeleton with no level 1 to say that it is not for beginners", () => {
    const noLevelOne = changed((skeleton) => {
      skeleton.variants = skeleton.variants.filter(({ level }) => level !== 1);
    });
    expect(checksOf(noLevelOne)).toEqual(["beginner-flag"]);
    expect(checksOf({ ...noLevelOne, notForBeginners: true })).toEqual([]);
  });
});

describe("variantEquipment", () => {
  it("gives the equipment of the techniques of the variant", () => {
    const omelette = skeletons.find(({ key }) => key === "omelette_frittata");
    const levelThree = omelette?.variants.find(({ level }) => level === 3);
    expect(levelThree && variantEquipment(levelThree, techniques)).toEqual([
      "oven",
      "hob",
    ]);
  });
});
