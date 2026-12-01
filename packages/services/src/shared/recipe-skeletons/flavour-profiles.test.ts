import { describe, expect, it } from "vitest";
import { lexiconIdOfFoodName } from "../../ai/compatibility";
import { ciqualFixture } from "../../db/fixtures/ciqual";
import { flavourProfiles } from "./flavour-profiles";
import { allowedProfilesOf, profileSpicesAllowed, skeletonOf } from "./index";

/**
 * The CIQUAL name of each spice food, as a person reads it in the table. The
 * committed CIQUAL subset is real ANSES data (`pnpm ciqual:fixture`), and the
 * fixture script keeps each food that a profile names.
 */
const CIQUAL_NAMES: Record<string, string> = {
  "11005": "Curry, poudre",
  "11015": "Poivre noir, poudre",
  "11042": "Cumin, graine",
  "11048": "Noix de muscade",
  "11049": "Paprika, poudre",
  "11089": "Curcuma, poudre",
};

const spices = flavourProfiles.flatMap((profile) =>
  profile.spices.map((spice) => ({ profile: profile.key, ...spice })),
);

describe("the spices of the flavour profiles (REM-243)", () => {
  it("each spice is a food of the CIQUAL table, with the expected name", () => {
    const names = new Map(
      ciqualFixture.foods.map((food) => [food.code, food.nameFr]),
    );
    expect(spices.length).toBeGreaterThan(0);
    for (const spice of spices) {
      expect(
        names.get(spice.foodCode),
        `${spice.profile}: ${spice.name}`,
      ).toBe(CIQUAL_NAMES[spice.foodCode]);
    }
  });

  it("each spice word is a word of the gate's lexicon", () => {
    for (const spice of spices) {
      expect(
        lexiconIdOfFoodName(spice.name),
        `${spice.profile}: ${spice.name}`,
      ).not.toBeNull();
    }
  });

  it("names each spice food once in the table above", () => {
    expect(new Set(spices.map(({ foodCode }) => foodCode))).toEqual(
      new Set(Object.keys(CIQUAL_NAMES)),
    );
  });
});

describe("allowedProfilesOf", () => {
  const skeleton = skeletonOf("soupe_repas");
  const all = new Set(spices.map(({ foodCode }) => foodCode));

  it("keeps each profile of the skeleton when each spice is allowed", () => {
    expect(skeleton).not.toBeNull();
    if (!skeleton) {
      return;
    }
    expect(allowedProfilesOf(skeleton, all).map(({ key }) => key)).toEqual(
      flavourProfiles
        .filter(({ key }) => skeleton.profiles.includes(key))
        .map(({ key }) => key),
    );
  });

  it("drops a profile when one of its spices is not allowed", () => {
    if (!skeleton) {
      return;
    }
    const noPepper = new Set([...all].filter((code) => code !== "11015"));
    const kept = allowedProfilesOf(skeleton, noPepper);
    expect(kept.length).toBeLessThan(skeleton.profiles.length);
    for (const profile of kept) {
      expect(profile.spices.map(({ foodCode }) => foodCode)).not.toContain(
        "11015",
      );
      expect(profileSpicesAllowed(profile, noPepper)).toBe(true);
    }
  });

  it("gives no profile when no spice is allowed", () => {
    if (!skeleton) {
      return;
    }
    const withSpices = allowedProfilesOf(skeleton, new Set()).filter(
      ({ spices: list }) => list.length > 0,
    );
    expect(withSpices).toEqual([]);
  });
});
