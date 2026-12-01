import { createHash } from "node:crypto";
import { env } from "../../../server/env";
import { operatorRoles } from "../../../shared/operator";
import {
  flavourProfiles,
  generationEnvironmentOf,
  skeletonOf,
  skeletonProblems,
  skeletonUse,
  skeletons,
  techniques,
  type FlavourProfile,
  type GenerationEnvironment,
  type Skeleton,
  type SkeletonProblem,
  type SkeletonUse,
  type Technique,
} from "../../../shared/recipe-skeletons";
import type { MealSlot } from "../../../shared/meal-configuration";
import { err, ok, type Result } from "../../../shared/result";
import type { RecipeLevel } from "../../../shared/structured-recipe";
import type { Id } from "../../../types";
import type { OperatorRole } from "../../models/operator";
import { clearAppSetting, getAppSetting, setAppSetting } from "../app-settings";
import { recordAuditEvent } from "../audit";

/**
 * The mark « vérifié » of a dish skeleton (REM-193, D-34, D-32).
 *
 * The skeletons are data of the code (`shared/recipe-skeletons`). The only
 * stored fact is the practitioner's mark: one row of `app_settings` for each
 * verified skeleton, with the fingerprint of what the practitioner read. The
 * fingerprint covers the skeleton, the techniques of its steps and the
 * profiles that it names (Jamie, 2026-12-01, Q3: the profiles and the
 * techniques are verified with the skeleton). Thus a change of the data in
 * the code makes the mark stale, and a stale mark reads as « non vérifié ».
 *
 * Three rules, and no caller can go around them:
 * - Only `setSkeletonVerified` sets or removes the mark, for a console role.
 * - A skeleton with an integrity problem is never verified and never used.
 * - Each change of the mark writes an audit event.
 */

const SETTING_PREFIX = "recipe_skeleton.verified.";

const settingKey = (key: string) => `${SETTING_PREFIX}${key}`;

/** The console account that asks. The service reads its role, never a flag. */
export type SkeletonOperator = {
  id: Id;
  email: string;
  name: string;
  role: OperatorRole;
};

export type SkeletonVerification =
  | { state: "not_verified" }
  /** The skeleton changed after the mark: it reads as not verified. */
  | { state: "changed"; byName: string; at: Date }
  | { state: "verified"; byName: string; at: Date };

export type SkeletonEntry = {
  skeleton: Skeleton;
  /** The techniques of its steps and the profiles that it names. */
  techniques: readonly Technique[];
  profiles: readonly FlavourProfile[];
  problems: readonly SkeletonProblem[];
  verification: SkeletonVerification;
};

const techniquesOf = (skeleton: Skeleton): Technique[] => {
  const keys = new Set(
    skeleton.variants.flatMap(({ steps }) => steps.map((s) => s.technique)),
  );
  return techniques.filter(({ key }) => keys.has(key));
};

const profilesOf = (skeleton: Skeleton): FlavourProfile[] =>
  flavourProfiles.filter(({ key }) => skeleton.profiles.includes(key));

/** The fingerprint of what the practitioner reads for one skeleton. */
export const skeletonFingerprint = (skeleton: Skeleton): string =>
  createHash("sha256")
    .update(
      JSON.stringify({
        skeleton,
        techniques: techniquesOf(skeleton),
        profiles: profilesOf(skeleton),
      }),
      "utf8",
    )
    .digest("hex");

type StoredMark = { fingerprint: string };

const markOf = (value: string): StoredMark | null => {
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === "object" &&
      parsed !== null &&
      "fingerprint" in parsed &&
      typeof parsed.fingerprint === "string"
      ? { fingerprint: parsed.fingerprint }
      : null;
  } catch {
    return null;
  }
};

const verificationOf = async (
  skeleton: Skeleton,
): Promise<SkeletonVerification> => {
  const stored = await getAppSetting(settingKey(skeleton.key));
  if (!stored) {
    return { state: "not_verified" };
  }
  const mark = markOf(stored.value);
  const by = { byName: stored.updatedByName, at: stored.updatedAt };
  return mark?.fingerprint === skeletonFingerprint(skeleton)
    ? { state: "verified", ...by }
    : { state: "changed", ...by };
};

const problemsOf = (skeleton: Skeleton) =>
  skeletonProblems(skeleton, techniques, flavourProfiles);

const entryOf = async (skeleton: Skeleton): Promise<SkeletonEntry> => ({
  skeleton,
  techniques: techniquesOf(skeleton),
  profiles: profilesOf(skeleton),
  problems: problemsOf(skeleton),
  verification: await verificationOf(skeleton),
});

/** True when the skeleton is verified and its content is what was verified. */
export const isSkeletonVerified = async (key: string): Promise<boolean> => {
  const skeleton = skeletonOf(key);
  return (
    skeleton !== null &&
    problemsOf(skeleton).length === 0 &&
    (await verificationOf(skeleton)).state === "verified"
  );
};

/** The environment of this deployment, for the rule of `skeletonUse`. */
export const generationEnvironment = (): GenerationEnvironment => {
  const { VERCEL_TARGET_ENV, NODE_ENV } = env();
  return generationEnvironmentOf({
    vercelTargetEnv: VERCEL_TARGET_ENV,
    nodeEnv: NODE_ENV,
  });
};

/**
 * The answer of `skeletonUse` for one skeleton, with the stored mark and the
 * environment of this deployment. A product call: it checks no actor, as the
 * skeletons hold no patient data. An unknown key is `not_sound`.
 */
export const skeletonUseFor = async (
  key: string,
  patient: { level?: RecipeLevel; meal?: MealSlot } = {},
): Promise<SkeletonUse> => {
  const skeleton = skeletonOf(key);
  if (skeleton === null) {
    return { usable: false, reason: "not_sound" };
  }
  return skeletonUse({
    skeleton,
    verified: (await verificationOf(skeleton)).state === "verified",
    sound: problemsOf(skeleton).length === 0,
    environment: generationEnvironment(),
    ...(patient.level === undefined ? {} : { patientLevel: patient.level }),
    ...(patient.meal === undefined ? {} : { meal: patient.meal }),
  });
};

const NO_ROLE = err(
  "not_permitted",
  "only a console account reads or verifies the dish skeletons",
);

const hasConsoleRole = (operator: SkeletonOperator) =>
  (operatorRoles as readonly string[]).includes(operator.role);

/** Each skeleton with its tables, its problems and its mark, for the console. */
export const listSkeletonEntries = async (
  operator: SkeletonOperator,
): Promise<Result<readonly SkeletonEntry[]>> =>
  hasConsoleRole(operator)
    ? ok(await Promise.all(skeletons.map(entryOf)))
    : NO_ROLE;

/** One skeleton for the console. An unknown key is `not_found`. */
export const getSkeletonEntry = async (
  operator: SkeletonOperator,
  key: string,
): Promise<Result<SkeletonEntry>> => {
  if (!hasConsoleRole(operator)) {
    return NO_ROLE;
  }
  const skeleton = skeletonOf(key);
  return skeleton ? ok(await entryOf(skeleton)) : err("not_found", "no such skeleton");
};

/**
 * Set or remove the mark « vérifié ». A call that changes nothing writes no
 * event. A skeleton with an integrity problem is refused. A stale mark is
 * replaced by a new one, and that writes the event `recipe_skeleton.verified`.
 */
export const setSkeletonVerified = async (
  operator: SkeletonOperator,
  key: string,
  verified: boolean,
): Promise<Result<SkeletonEntry>> => {
  if (!hasConsoleRole(operator)) {
    return NO_ROLE;
  }
  const skeleton = skeletonOf(key);
  if (!skeleton) {
    return err("not_found", "no such skeleton");
  }
  const before = await entryOf(skeleton);
  if (verified === (before.verification.state === "verified")) {
    return ok(before);
  }
  if (verified) {
    if (before.problems.length > 0) {
      return err(
        "invalid_input",
        "a skeleton with an integrity problem cannot be verified",
      );
    }
    await setAppSetting(
      settingKey(key),
      JSON.stringify({ fingerprint: skeletonFingerprint(skeleton) }),
      { id: operator.id, name: operator.name },
    );
  } else {
    await clearAppSetting(settingKey(key));
  }
  await recordAuditEvent({
    actor: { id: operator.id, email: operator.email, name: operator.name },
    action: verified
      ? "recipe_skeleton.verified"
      : "recipe_skeleton.verification_removed",
    targetType: "recipe_skeleton",
    targetId: key,
    targetLabel: skeleton.title,
    detail: verified ? "" : before.verification.state,
  });
  return ok(await entryOf(skeleton));
};
