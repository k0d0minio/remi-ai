import { beforeAll, describe, expect, it } from "vitest";

import { registerDatabase } from "../../client";
import { createMemoryDatabase } from "../../test-helpers";
import { listUnknownFoodTermRows, recordUnknownFoodTerms } from "./index";

beforeAll(() => {
  registerDatabase(createMemoryDatabase());
});

describe("the list of the unknown words (REM-234)", () => {
  it("adds a word one time, counts it again, and keeps its first example", async () => {
    await recordUnknownFoodTerms(
      [{ term: "zwanzeke", example: "Zwanzeke" }],
      new Date("2026-12-01T10:00:00Z"),
    );
    await recordUnknownFoodTerms(
      [{ term: "zwanzeke", example: "zwanzekes" }],
      new Date("2026-12-01T11:00:00Z"),
    );

    const [row] = (await listUnknownFoodTermRows()).filter(
      (entry) => entry.term === "zwanzeke",
    );
    expect(row?.count).toBe(2);
    expect(row?.example).toBe("Zwanzeke");
    expect(row?.lastSeenAt.toISOString()).toBe("2026-12-01T11:00:00.000Z");
  });

  it("counts a word once when one meal has it two times", async () => {
    await recordUnknownFoodTerms([
      { term: "kinder bueno", example: "Kinder Bueno" },
      { term: "kinder bueno", example: "kinder bueno" },
    ]);

    const [row] = (await listUnknownFoodTermRows()).filter(
      (entry) => entry.term === "kinder bueno",
    );
    expect(row?.count).toBe(1);
  });

  it("lists the most frequent word first", async () => {
    const terms = (await listUnknownFoodTermRows()).map((entry) => entry.term);

    expect(terms.indexOf("zwanzeke")).toBeLessThan(terms.indexOf("kinder bueno"));
  });

  it("has no field for a patient or a meal", async () => {
    const [row] = await listUnknownFoodTermRows();

    expect(Object.keys(row ?? {}).sort()).toEqual(
      [
        "count",
        "createdAt",
        "example",
        "firstSeenAt",
        "id",
        "lastSeenAt",
        "term",
        "updatedAt",
      ].sort(),
    );
  });
});
