import { describe, expect, it } from "vitest";

import { FOOD_SEASON_ROWS, isInSeason, seasonKeyOf } from "./food-seasons";

describe("food seasons", () => {
  it("reads a CIQUAL name before its first comma", () => {
    expect(seasonKeyOf("Poireau, cru")).toBe("poireau");
    expect(seasonKeyOf("Petits pois, crus")).toBe(seasonKeyOf("petit pois"));
    expect(seasonKeyOf("Épinard, cru")).toBe("epinard");
  });

  it("does not take a pomme de terre for a pomme", () => {
    expect(seasonKeyOf("Pomme de terre, crue")).not.toBe(seasonKeyOf("Pomme"));
  });

  it("knows the season of a leek in Belgium", () => {
    expect(isInSeason("Poireau, cru", "2026-12-01")).toBe(true);
    expect(isInSeason("Poireau, cru", "2026-07-01")).toBe(false);
  });

  it("gives no season to a food with no row, or to a day that is not a date", () => {
    expect(isInSeason("Banane, pulpe, crue", "2026-12-01")).toBe(false);
    expect(isInSeason("Poireau, cru", "décembre")).toBe(false);
  });

  it("has months from 1 to 12, and one row for each name", () => {
    const keys = FOOD_SEASON_ROWS.map(([name]) => seasonKeyOf(name));

    expect(new Set(keys).size).toBe(keys.length);
    for (const [, months] of FOOD_SEASON_ROWS) {
      expect(months.length).toBeGreaterThan(0);
      expect(months.every((m) => Number.isInteger(m) && m >= 1 && m <= 12)).toBe(
        true,
      );
    }
  });
});
