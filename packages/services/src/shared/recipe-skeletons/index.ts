/**
 * The dish skeletons, the flavour profiles and the technique table (REM-193).
 * Isomorphic data and pure rules: the console renders them, the generation
 * reads them.
 */
import { flavourProfiles } from "./flavour-profiles";
import { skeletonProblems } from "./integrity";
import type { Skeleton } from "./schema";
import { skeletons } from "./skeletons";
import { techniques } from "./techniques";

export {
  flavourProfileSchema,
  skeletonRatioSchema,
  skeletonSchema,
  skeletonSlotSchema,
  skeletonStepSchema,
  skeletonVariantSchema,
  techniqueSchema,
} from "./schema";
export type {
  FlavourProfile,
  Skeleton,
  SkeletonRatio,
  SkeletonSlot,
  SkeletonStep,
  SkeletonVariant,
  Technique,
} from "./schema";
export { techniques } from "./techniques";
export { flavourProfiles } from "./flavour-profiles";
export { skeletons } from "./skeletons";
export {
  skeletonDataProblems,
  skeletonLevels,
  skeletonProblems,
  stepSlotKeys,
  variantEquipment,
  variantTechniqueLevel,
} from "./integrity";
export type { SkeletonProblem } from "./integrity";
export { generationEnvironmentOf, skeletonUse } from "./choice";
export type {
  GenerationEnvironment,
  SkeletonUse,
  SkeletonUseInput,
} from "./choice";

/** The skeleton of a key, or null. */
export const skeletonOf = (key: string): Skeleton | null =>
  skeletons.find((skeleton) => skeleton.key === key) ?? null;

/** True when the skeleton has no integrity problem against the tables. */
export const isSkeletonSound = (skeleton: Skeleton): boolean =>
  skeletonProblems(skeleton, techniques, flavourProfiles).length === 0;
