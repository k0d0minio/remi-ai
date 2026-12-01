/**
 * The dish skeletons, the flavour profiles and the technique table (REM-193).
 * Isomorphic data and pure rules: the console renders them, the generation
 * reads them.
 */
import { flavourProfiles } from "./flavour-profiles";
import { skeletonProblems } from "./integrity";
import type { FlavourProfile, Skeleton } from "./schema";
import { skeletons } from "./skeletons";
import { techniques } from "./techniques";

export {
  flavourProfileSchema,
  profileSpiceSchema,
  skeletonRatioSchema,
  skeletonSchema,
  skeletonSlotSchema,
  skeletonStepSchema,
  skeletonVariantSchema,
  techniqueSchema,
} from "./schema";
export type {
  FlavourProfile,
  ProfileSpice,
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

/**
 * True when each spice of the profile is a food that the patient may eat
 * (REM-243). `allowed` holds the CIQUAL codes of the allowed list of
 * `generation/01-aliments-permis`.
 */
export const profileSpicesAllowed = (
  profile: FlavourProfile,
  allowed: ReadonlySet<string>,
): boolean => profile.spices.every(({ foodCode }) => allowed.has(foodCode));

/**
 * The profiles of a skeleton that the model may choose: each spice is
 * allowed (REM-243). An empty list: the skeleton is not offered (Q6).
 */
export const allowedProfilesOf = (
  skeleton: Skeleton,
  allowed: ReadonlySet<string>,
  profiles: readonly FlavourProfile[] = flavourProfiles,
): FlavourProfile[] =>
  profiles.filter(
    (profile) =>
      skeleton.profiles.includes(profile.key) &&
      profileSpicesAllowed(profile, allowed),
  );
