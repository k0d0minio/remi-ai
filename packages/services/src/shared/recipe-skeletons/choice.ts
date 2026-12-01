import type { MealSlot } from "../meal-configuration";
import type { RecipeLevel } from "../structured-recipe";
import { skeletonLevels } from "./integrity";
import type { Skeleton } from "./schema";

/**
 * The one rule that says if a skeleton can start a generation for a patient
 * (REM-193). The assembler (REM-194) and the plan of the week (REM-91) call
 * it. No other code decides it.
 *
 * - `production`: only a skeleton that the practitioner verified.
 * - `test` (UAT, the previews, a developer's machine): a skeleton that is not
 *   verified also serves. Each patient of those databases is fictional, and
 *   no real patient is in them (Jamie, 2026-12-01, Q5).
 * - Never a skeleton whose lowest level is above the level of the patient.
 *   With no answer from the patient, the level is 1: an easy recipe suits
 *   everyone, a hard one does not.
 * - Never a skeleton with an integrity problem.
 * - With a meal, only a skeleton that suits that meal.
 */

export type GenerationEnvironment = "production" | "test";

export type SkeletonUseInput = {
  skeleton: Skeleton;
  /** The skeleton is verified, and its content is what was verified. */
  verified: boolean;
  /** The skeleton has no integrity problem. */
  sound: boolean;
  environment: GenerationEnvironment;
  /** The cooking level of the patient. Absent: 1. */
  patientLevel?: RecipeLevel;
  meal?: MealSlot;
};

export type SkeletonUse =
  | { usable: true; level: RecipeLevel }
  | {
      usable: false;
      reason: "not_sound" | "not_verified" | "level_too_high" | "meal";
    };

/**
 * The answer for one skeleton. `level` is the variant to use: the highest
 * level of the skeleton that is not above the level of the patient.
 */
export const skeletonUse = (input: SkeletonUseInput): SkeletonUse => {
  if (!input.sound) {
    return { usable: false, reason: "not_sound" };
  }
  if (input.environment === "production" && !input.verified) {
    return { usable: false, reason: "not_verified" };
  }
  if (input.meal !== undefined && !input.skeleton.meals.includes(input.meal)) {
    return { usable: false, reason: "meal" };
  }
  const patientLevel = input.patientLevel ?? 1;
  const level = skeletonLevels(input.skeleton)
    .filter((candidate) => candidate <= patientLevel)
    .at(-1);
  return level === undefined
    ? { usable: false, reason: "level_too_high" }
    : { usable: true, level };
};

/**
 * The environment of a deployment. `VERCEL_TARGET_ENV` is `production`,
 * `uat` or `preview` on Vercel. With no Vercel value, a production build is
 * production: when the signal is missing, the strict rule applies.
 */
export const generationEnvironmentOf = (values: {
  vercelTargetEnv?: string;
  nodeEnv?: string;
}): GenerationEnvironment => {
  if (values.vercelTargetEnv) {
    return values.vercelTargetEnv === "production" ? "production" : "test";
  }
  return values.nodeEnv === "production" ? "production" : "test";
};
