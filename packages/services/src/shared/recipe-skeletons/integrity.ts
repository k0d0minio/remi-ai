import type { RecipeEquipment, RecipeLevel } from "../structured-recipe";
import { recipeEquipment } from "../structured-recipe";
import {
  flavourProfileSchema,
  skeletonSchema,
  techniqueSchema,
  type FlavourProfile,
  type Skeleton,
  type SkeletonVariant,
  type Technique,
} from "./schema";

/**
 * The integrity checks of the skeleton data (REM-193). The schema checks the
 * shape of one value. These checks read the values together: a step that
 * names a slot that the skeleton does not have, a technique that the table
 * does not have, a variant easier than its most difficult technique.
 *
 * Each problem has an id and the place where it is. An empty list is a
 * skeleton that the console can show and the generation can read. A skeleton
 * with a problem is never verified and never used.
 */

export type SkeletonProblem = {
  /** The id of the check, in kebab-case. */
  check:
    | "schema"
    | "duplicate-key"
    | "grams-range"
    | "ratio-slot"
    | "ratio-range"
    | "step-slot"
    | "required-slot-unused"
    | "unknown-technique"
    | "unknown-profile"
    | "step-above-level"
    | "duplicate-level"
    | "level-order"
    | "beginner-flag"
    | "minutes-range";
  /** Where: the key of the skeleton, then the slot, ratio or step. */
  where: string;
  message: string;
};

/** The slot names that a step text writes between braces. */
export const stepSlotKeys = (text: string): string[] =>
  [...text.matchAll(/\{([a-z][a-z0-9_]*)\}/g)].map((match) => match[1] ?? "");

const duplicates = (values: readonly string[]): string[] =>
  values.filter((value, index) => values.indexOf(value) !== index);

/** The level of the most difficult technique of a variant, or 1. */
export const variantTechniqueLevel = (
  variant: SkeletonVariant,
  table: readonly Technique[],
): RecipeLevel =>
  variant.steps.reduce<RecipeLevel>((level, step) => {
    const technique = table.find(({ key }) => key === step.technique);
    return technique && technique.level > level ? technique.level : level;
  }, 1);

/** The equipment that a variant needs: the equipment of its techniques. */
export const variantEquipment = (
  variant: SkeletonVariant,
  table: readonly Technique[],
): RecipeEquipment[] => {
  const needed = new Set(
    variant.steps.flatMap(
      (step) => table.find(({ key }) => key === step.technique)?.equipment ?? [],
    ),
  );
  return recipeEquipment.filter((item) => needed.has(item));
};

/** The levels that a skeleton permits, from the lowest. */
export const skeletonLevels = (skeleton: Skeleton): RecipeLevel[] =>
  skeleton.variants.map(({ level }) => level).sort((a, b) => a - b);

/** The problems of one skeleton against the technique and profile tables. */
export const skeletonProblems = (
  value: unknown,
  table: readonly Technique[],
  profiles: readonly FlavourProfile[],
): SkeletonProblem[] => {
  const parsed = skeletonSchema.safeParse(value);
  if (!parsed.success) {
    return [
      {
        check: "schema",
        where:
          typeof value === "object" && value !== null && "key" in value
            ? String(value.key)
            : "?",
        message: parsed.error.issues[0]?.message ?? "the skeleton is not valid",
      },
    ];
  }
  const skeleton = parsed.data;
  const at = (place: string) => `${skeleton.key}/${place}`;
  const problems: SkeletonProblem[] = [];
  const slotKeys = new Set(skeleton.slots.map(({ key }) => key));

  for (const key of duplicates(skeleton.slots.map(({ key }) => key))) {
    problems.push({
      check: "duplicate-key",
      where: at(key),
      message: "two slots have the same key",
    });
  }
  for (const slot of skeleton.slots) {
    if (slot.minGrams > slot.maxGrams) {
      problems.push({
        check: "grams-range",
        where: at(slot.key),
        message: "the minimum of grams is above the maximum",
      });
    }
  }
  skeleton.ratios.forEach((ratio, index) => {
    for (const key of [ratio.slot, ratio.per]) {
      if (!slotKeys.has(key)) {
        problems.push({
          check: "ratio-slot",
          where: at(`ratio ${index + 1}`),
          message: `the ratio names the slot ${key}, which the skeleton does not have`,
        });
      }
    }
    if (ratio.min > ratio.max) {
      problems.push({
        check: "ratio-range",
        where: at(`ratio ${index + 1}`),
        message: "the minimum of the ratio is above the maximum",
      });
    }
  });
  for (const key of skeleton.profiles) {
    if (!profiles.some((profile) => profile.key === key)) {
      problems.push({
        check: "unknown-profile",
        where: at(key),
        message: `the profile ${key} is not in the table of profiles`,
      });
    }
  }

  const levels = skeleton.variants.map(({ level }) => level);
  for (const level of new Set(duplicates(levels.map(String)))) {
    problems.push({
      check: "duplicate-level",
      where: at(`level ${level}`),
      message: "two variants have the same level",
    });
  }
  if (levels.some((level, index) => index > 0 && level < (levels[index - 1] ?? 0))) {
    problems.push({
      check: "level-order",
      where: at("variants"),
      message: "the variants are not in the order of their levels",
    });
  }
  if (skeleton.notForBeginners === levels.includes(1)) {
    problems.push({
      check: "beginner-flag",
      where: at("variants"),
      message: skeleton.notForBeginners
        ? "a skeleton not for beginners has a variant of level 1"
        : "a skeleton with no variant of level 1 must say that it is not for beginners",
    });
  }

  const required = skeleton.slots.filter((slot) => slot.required);
  for (const variant of skeleton.variants) {
    const used = new Set<string>();
    variant.steps.forEach((step, index) => {
      const where = at(`level ${variant.level}, step ${index + 1}`);
      for (const key of stepSlotKeys(step.text)) {
        used.add(key);
        if (!slotKeys.has(key)) {
          problems.push({
            check: "step-slot",
            where,
            message: `the step names the slot ${key}, which the skeleton does not have`,
          });
        }
      }
      const technique = table.find(({ key }) => key === step.technique);
      if (!technique) {
        problems.push({
          check: "unknown-technique",
          where,
          message: `the technique ${step.technique} is not in the technique table`,
        });
      } else if (technique.level > variant.level) {
        problems.push({
          check: "step-above-level",
          where,
          message: `the technique ${technique.key} is of level ${technique.level}, above the level of the variant`,
        });
      }
      if (step.minutes && step.minutes.min > step.minutes.max) {
        problems.push({
          check: "minutes-range",
          where,
          message: "the minimum of minutes is above the maximum",
        });
      }
    });
    for (const slot of required) {
      if (!used.has(slot.key)) {
        problems.push({
          check: "required-slot-unused",
          where: at(`level ${variant.level}`),
          message: `the required slot ${slot.key} is in no step of this level`,
        });
      }
    }
  }
  return problems;
};

/** The problems of the three tables together: each row and each key. */
export const skeletonDataProblems = (data: {
  skeletons: readonly unknown[];
  techniques: readonly unknown[];
  profiles: readonly unknown[];
}): SkeletonProblem[] => {
  const problems: SkeletonProblem[] = [];
  const techniques: Technique[] = [];
  const profiles: FlavourProfile[] = [];
  for (const value of data.techniques) {
    const parsed = techniqueSchema.safeParse(value);
    if (parsed.success) {
      techniques.push(parsed.data);
    } else {
      problems.push({
        check: "schema",
        where: "techniques",
        message: parsed.error.issues[0]?.message ?? "a technique is not valid",
      });
    }
  }
  for (const value of data.profiles) {
    const parsed = flavourProfileSchema.safeParse(value);
    if (parsed.success) {
      profiles.push(parsed.data);
    } else {
      problems.push({
        check: "schema",
        where: "profiles",
        message: parsed.error.issues[0]?.message ?? "a profile is not valid",
      });
    }
  }
  const keysOf = (rows: readonly unknown[]) =>
    rows.flatMap((row) =>
      typeof row === "object" && row !== null && "key" in row
        ? [String(row.key)]
        : [],
    );
  for (const [where, rows] of [
    ["techniques", data.techniques],
    ["profiles", data.profiles],
    ["skeletons", data.skeletons],
  ] as const) {
    for (const key of duplicates(keysOf(rows))) {
      problems.push({
        check: "duplicate-key",
        where: `${where}/${key}`,
        message: "two rows have the same key",
      });
    }
  }
  for (const skeleton of data.skeletons) {
    problems.push(...skeletonProblems(skeleton, techniques, profiles));
  }
  return problems;
};
