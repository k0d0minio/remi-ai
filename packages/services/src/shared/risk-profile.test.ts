import { describe, expect, it } from "vitest";
import {
  noRiskProfileEntry,
  riskAgeKnown,
  riskFlagsOf,
  type RiskProfileEntry,
} from "./risk-profile";

const DAY = "2026-12-01";

const entry = (rest: Partial<RiskProfileEntry>): RiskProfileEntry => ({
  ...noRiskProfileEntry,
  ...rest,
});

describe("the flags of the risk profile (REM-239)", () => {
  it("has no flag for an empty entry", () => {
    expect(riskFlagsOf(noRiskProfileEntry, DAY)).toEqual([]);
  });

  it("gives the four flags in their fixed order", () => {
    expect(
      riskFlagsOf(
        entry({
          eatingDisorder: true,
          renal: true,
          specialSituation: "pregnancy_3",
          birthDate: "1940-01-01",
        }),
        DAY,
      ),
    ).toEqual(["grossesse", "trouble-alimentaire", "renal", "75-ans-et-plus"]);
  });

  it("reads a pregnancy from the three trimesters only", () => {
    for (const situation of ["pregnancy_1", "pregnancy_2", "pregnancy_3"]) {
      expect(
        riskFlagsOf(entry({ specialSituation: situation }), DAY),
      ).toEqual(["grossesse"]);
    }
    for (const situation of [
      "none",
      "lactation_first_6_months",
      "pathology",
      null,
    ]) {
      expect(riskFlagsOf(entry({ specialSituation: situation }), DAY)).toEqual(
        [],
      );
    }
  });

  it("takes the age on the day of the protocol", () => {
    const born = entry({ birthDate: "1951-12-01" });
    expect(riskFlagsOf(born, "2026-11-30")).toEqual([]);
    expect(riskFlagsOf(born, "2026-12-01")).toEqual(["75-ans-et-plus"]);
  });

  it("gives no age flag, and says so, without a valid birth date", () => {
    for (const birthDate of [null, "not a date"]) {
      expect(riskFlagsOf(entry({ birthDate }), DAY)).toEqual([]);
      expect(riskAgeKnown(entry({ birthDate }), DAY)).toBe(false);
    }
    expect(riskAgeKnown(entry({ birthDate: "1990-05-05" }), DAY)).toBe(true);
  });
});
