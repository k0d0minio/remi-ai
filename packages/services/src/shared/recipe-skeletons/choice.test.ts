import { describe, expect, it } from "vitest";
import { generationEnvironmentOf, skeletonUse } from "./choice";
import type { Skeleton } from "./schema";
import { skeletons } from "./skeletons";

const poelee = skeletons[0] as Skeleton;

/** A skeleton that cannot be made at level 1, like a risotto. */
const notForBeginners: Skeleton = {
  ...poelee,
  key: "essai_sans_niveau_1",
  notForBeginners: true,
  variants: poelee.variants.filter(({ level }) => level !== 1),
};

const input = {
  skeleton: poelee,
  verified: true,
  sound: true,
  environment: "production" as const,
};

describe("skeletonUse", () => {
  it("gives a verified skeleton in production, at the level of the patient", () => {
    expect(skeletonUse({ ...input, patientLevel: 2 })).toEqual({
      usable: true,
      level: 2,
    });
  });

  it("takes level 1 when the patient gave no level", () => {
    expect(skeletonUse(input)).toEqual({ usable: true, level: 1 });
  });

  it("refuses a skeleton that is not verified in production", () => {
    expect(skeletonUse({ ...input, verified: false })).toEqual({
      usable: false,
      reason: "not_verified",
    });
  });

  it("gives a skeleton that is not verified on the test environment (Q5)", () => {
    expect(
      skeletonUse({ ...input, verified: false, environment: "test" }),
    ).toEqual({ usable: true, level: 1 });
  });

  it("refuses a skeleton with no level 1 to a patient of level 1", () => {
    expect(skeletonUse({ ...input, skeleton: notForBeginners })).toEqual({
      usable: false,
      reason: "level_too_high",
    });
    expect(
      skeletonUse({ ...input, skeleton: notForBeginners, environment: "test" }),
    ).toEqual({ usable: false, reason: "level_too_high" });
    expect(
      skeletonUse({ ...input, skeleton: notForBeginners, patientLevel: 3 }),
    ).toEqual({ usable: true, level: 3 });
  });

  it("refuses a skeleton with an integrity problem, everywhere", () => {
    expect(
      skeletonUse({ ...input, sound: false, environment: "test" }),
    ).toEqual({ usable: false, reason: "not_sound" });
  });

  it("refuses a skeleton for a meal that it does not suit", () => {
    expect(skeletonUse({ ...input, meal: "breakfast" })).toEqual({
      usable: false,
      reason: "meal",
    });
  });
});

describe("generationEnvironmentOf", () => {
  it("reads production only for the production deployment", () => {
    expect(generationEnvironmentOf({ vercelTargetEnv: "production" })).toBe(
      "production",
    );
    expect(generationEnvironmentOf({ vercelTargetEnv: "uat" })).toBe("test");
    expect(generationEnvironmentOf({ vercelTargetEnv: "preview" })).toBe(
      "test",
    );
  });

  it("takes production for a production build with no Vercel value", () => {
    expect(generationEnvironmentOf({ nodeEnv: "production" })).toBe(
      "production",
    );
    expect(generationEnvironmentOf({ nodeEnv: "development" })).toBe("test");
  });
});
