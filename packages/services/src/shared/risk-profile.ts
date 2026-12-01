import type { SpecialSituation } from "./calculations";
import { ageInYears } from "./format";

/**
 * The risk profile of a patient (REM-239): the cases that ask REMI for more
 * care. It is part of level 1 of the resolved protocol, so it applies at once,
 * like an allergy, with no new validation of the protocol.
 *
 * Two flags are the practitioner's own boxes on the file. Two come from data
 * the file already holds (Jamie, 2026-12-01, Q1 and Q2):
 *
 * - `grossesse` from the « situation particulière » of the validated calorie
 *   target (a pregnancy trimester);
 * - `75-ans-et-plus` from the birth date, on the date of the protocol.
 *
 * The ids are stable: the steps of `@remi/agent` read them, never the labels.
 * The patient never sees the profile (Q4).
 */
export const riskFlags = [
  "grossesse",
  "trouble-alimentaire",
  "renal",
  "75-ans-et-plus",
] as const;

export type RiskFlag = (typeof riskFlags)[number];

/** The text of each flag, as the practitioner reads it on the file. */
export const riskFlagLabels = {
  grossesse: { fr: "Grossesse" },
  "trouble-alimentaire": { fr: "Antécédent de trouble alimentaire" },
  renal: { fr: "Maladie rénale" },
  "75-ans-et-plus": { fr: "75 ans ou plus" },
} as const satisfies Record<RiskFlag, { fr: string }>;

/** The French of a flag read back from a stored value. An unknown id shows as it is. */
export const riskFlagLabel = (flag: string): string =>
  (riskFlags as readonly string[]).includes(flag)
    ? riskFlagLabels[flag as RiskFlag].fr
    : flag;

/** The two flags that the practitioner ticks. The others are derived. */
export const enteredRiskFlags = ["trouble-alimentaire", "renal"] as const;

export type EnteredRiskFlag = (typeof enteredRiskFlags)[number];

export const isEnteredRiskFlag = (value: unknown): value is EnteredRiskFlag =>
  typeof value === "string" &&
  (enteredRiskFlags as readonly string[]).includes(value);

/** The age from which a patient has the flag `75-ans-et-plus`. */
export const RISK_AGE_YEARS = 75;

const pregnancySituations: readonly SpecialSituation[] = [
  "pregnancy_1",
  "pregnancy_2",
  "pregnancy_3",
];

/** What the file holds for the risk profile. */
export type RiskProfileEntry = {
  /** The practitioner's box « Antécédent de trouble alimentaire ». */
  eatingDisorder: boolean;
  /** The practitioner's box « Maladie rénale ». */
  renal: boolean;
  /** `patient_profiles.special_situation`. Null: not entered. */
  specialSituation: string | null;
  /** `YYYY-MM-DD`. Null: not entered. */
  birthDate: string | null;
};

export const noRiskProfileEntry: RiskProfileEntry = {
  eatingDisorder: false,
  renal: false,
  specialSituation: null,
  birthDate: null,
};

/**
 * The active flags on a `YYYY-MM-DD` day, in the order of `riskFlags`. A
 * birth date that is missing or not a date gives no age flag: the file shows
 * the missing date instead (`riskAgeKnown`).
 */
export const riskFlagsOf = (
  entry: RiskProfileEntry,
  date: string,
): RiskFlag[] => {
  const age = ageInYears(entry.birthDate, new Date(`${date}T00:00:00Z`));
  const active: Record<RiskFlag, boolean> = {
    grossesse: pregnancySituations.some(
      (situation) => situation === entry.specialSituation,
    ),
    "trouble-alimentaire": entry.eatingDisorder,
    renal: entry.renal,
    "75-ans-et-plus": age !== null && age >= RISK_AGE_YEARS,
  };
  return riskFlags.filter((flag) => active[flag]);
};

/** Whether the age flag can be read: the file has a valid birth date. */
export const riskAgeKnown = (entry: RiskProfileEntry, date: string): boolean =>
  ageInYears(entry.birthDate, new Date(`${date}T00:00:00Z`)) !== null;
