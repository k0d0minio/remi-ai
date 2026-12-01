import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { registerDatabase } from "../../client";
import { createMemoryDatabase } from "../../test-helpers";
import { systemActor } from "../access";
import { setAppSetting } from "../app-settings";
import { listAuditEvents } from "../audit";
import {
  generationEnvironment,
  getSkeletonEntry,
  isSkeletonVerified,
  listSkeletonEntries,
  setSkeletonVerified,
  skeletonUseFor,
  type SkeletonOperator,
} from "./index";

const practitioner: SkeletonOperator = {
  id: "22222222-2222-4222-8222-222222222222",
  email: "morgane@example.com",
  name: "Morgane",
  role: "practitioner",
};

/** A role that the console does not have: the service must refuse it. */
const stranger = {
  ...practitioner,
  role: "patient",
} as unknown as SkeletonOperator;

const SOUP = "soupe_repas";

const events = async (
  action: "recipe_skeleton.verified" | "recipe_skeleton.verification_removed",
) => listAuditEvents(systemActor, { action, limit: 500 });

beforeAll(() => {
  registerDatabase(createMemoryDatabase());
});

beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  await setSkeletonVerified(practitioner, SOUP, false);
});

describe("the console's list of skeletons", () => {
  it("gives the three skeletons, « non vérifié », with no problem", async () => {
    const list = await listSkeletonEntries(practitioner);
    expect(list.ok).toBe(true);
    if (!list.ok) {
      return;
    }
    expect(list.data.map(({ skeleton }) => skeleton.key)).toEqual([
      "poelee_legumineuse_cereale",
      "soupe_repas",
      "omelette_frittata",
    ]);
    for (const entry of list.data) {
      expect(entry.problems).toEqual([]);
      expect(entry.verification.state).toBe("not_verified");
      expect(entry.profiles.length).toBe(entry.skeleton.profiles.length);
      expect(entry.techniques.length).toBeGreaterThan(0);
    }
  });

  it("refuses an account with no console role", async () => {
    expect(await listSkeletonEntries(stranger)).toMatchObject({
      ok: false,
      error: "not_permitted",
    });
    expect(await setSkeletonVerified(stranger, SOUP, true)).toMatchObject({
      ok: false,
    });
  });

  it("answers not_found for an unknown key", async () => {
    expect(await getSkeletonEntry(practitioner, "risotto")).toMatchObject({
      ok: false,
      error: "not_found",
    });
  });
});

describe("the mark « vérifié »", () => {
  it("is set by the practitioner, with the name and the date, and an audit event", async () => {
    const before = (await events("recipe_skeleton.verified")).length;
    const result = await setSkeletonVerified(practitioner, SOUP, true);
    expect(result).toMatchObject({
      ok: true,
      data: { verification: { state: "verified", byName: "Morgane" } },
    });
    expect(await isSkeletonVerified(SOUP)).toBe(true);
    const written = await events("recipe_skeleton.verified");
    expect(written).toHaveLength(before + 1);
    expect(written[0]).toMatchObject({
      targetType: "recipe_skeleton",
      targetId: SOUP,
      targetLabel: "Soupe-repas",
    });
  });

  it("writes no event for a call that changes nothing", async () => {
    await setSkeletonVerified(practitioner, SOUP, true);
    const before = (await events("recipe_skeleton.verified")).length;
    await setSkeletonVerified(practitioner, SOUP, true);
    expect(await events("recipe_skeleton.verified")).toHaveLength(before);
  });

  it("is removed by the practitioner, with an audit event", async () => {
    await setSkeletonVerified(practitioner, SOUP, true);
    const before = (await events("recipe_skeleton.verification_removed"))
      .length;
    expect(
      await setSkeletonVerified(practitioner, SOUP, false),
    ).toMatchObject({
      ok: true,
      data: { verification: { state: "not_verified" } },
    });
    expect(await events("recipe_skeleton.verification_removed")).toHaveLength(
      before + 1,
    );
    expect(await isSkeletonVerified(SOUP)).toBe(false);
  });

  it("reads as « non vérifié » when the skeleton changed after the mark", async () => {
    // The fingerprint of another content: what a change of the data gives.
    await setAppSetting(
      "recipe_skeleton.verified.soupe_repas",
      JSON.stringify({ fingerprint: "the fingerprint of an older content" }),
      { id: practitioner.id, name: practitioner.name },
    );
    const entry = await getSkeletonEntry(practitioner, SOUP);
    expect(entry).toMatchObject({
      ok: true,
      data: { verification: { state: "changed", byName: "Morgane" } },
    });
    expect(await isSkeletonVerified(SOUP)).toBe(false);
    // A new mark replaces the stale one.
    expect(await setSkeletonVerified(practitioner, SOUP, true)).toMatchObject({
      ok: true,
      data: { verification: { state: "verified" } },
    });
  });
});

describe("skeletonUseFor", () => {
  it("runs on the test environment in the tests", () => {
    expect(generationEnvironment()).toBe("test");
  });

  it("gives a skeleton that is not verified on the test environment", async () => {
    expect(await skeletonUseFor(SOUP, { meal: "lunch" })).toEqual({
      usable: true,
      level: 1,
    });
  });

  it("refuses an unknown skeleton", async () => {
    expect(await skeletonUseFor("risotto")).toEqual({
      usable: false,
      reason: "not_sound",
    });
  });
});
