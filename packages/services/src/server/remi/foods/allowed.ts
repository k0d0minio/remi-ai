/**
 * The foods that REMI can use for one patient on one day — REM-196. The
 * contract is `generation/01-aliments-permis` of `@remi/agent`.
 *
 * The compatibility gate decides alone (D-16, D-30): each confirmed food
 * « cuisinable » goes through the gate for the patient and the day, and only
 * a `compatible` food stays. The list can thus never hold a food that the
 * gate refuses. This file adds the marks: to favour and to limit (the
 * resolved protocol), in season (`shared/food-seasons.ts`) and the Belgian
 * guidelines (`./guidelines.ts`) where the protocol says nothing.
 *
 * Pure: no I/O and no clock. `./load.ts` has the reads.
 */

import type { AllowedFoods, ResolvedProtocol } from "@remi/agent";

import {
  checkCompatibility,
  type CompatibilityResult,
  type GateFood,
  type PatientSafetyData,
} from "../../../ai/compatibility";
import type { RemiStageCheck } from "../../../db/models/remi-run";
import { isInSeason } from "../../../shared/food-seasons";
import { guidelineOf, type GuidelineFood } from "./guidelines";

export type AllowedFoodsInput = {
  /** The resolved protocol of the patient for the day. */
  protocol: ResolvedProtocol;
  /** Level 1 and the diet, as the gate reads them (`gateSafetyOf`). */
  safety: PatientSafetyData;
  /** The confirmed foods « cuisinables ». */
  foods: readonly GuidelineFood[];
  /** `YYYY-MM-DD` at the practice. */
  date: string;
};

export const ALLOWED_FOODS_CHECKS = [
  "gate-agrees",
  "confirmed-only",
  "marks-from-protocol",
  "guidelines-where-silent",
] as const;

type AllowedFoodsCheck = (typeof ALLOWED_FOODS_CHECKS)[number];

/** The unknowns of the gate that concern the patient, not one food. */
const BLOCKER_KINDS = ["unresolved_exclusion", "missing_patient_data"] as const;

type BlockerKind = (typeof BLOCKER_KINDS)[number];

const isBlocker = (kind: string): kind is BlockerKind =>
  (BLOCKER_KINDS as readonly string[]).includes(kind);

const gateOf = (
  safety: PatientSafetyData,
  food: GateFood,
  date: string,
): CompatibilityResult =>
  checkCompatibility(
    safety,
    { kind: "recipe", ingredients: [{ name: food.name, food }] },
    date,
  );

/** A patient with one eviction only: the question « does this term name this food ? ». */
const asEviction = (term: string): PatientSafetyData => ({
  allergens: [],
  noKnownAllergies: true,
  noKnownIntolerances: true,
  celiacDisease: false,
  diet: null,
  evictions: [{ term, startsOn: null, endsOn: null }],
});

/** An eviction with no date applies on any day. */
const ANY_DAY = "2000-01-01";

/**
 * True when the gate reads the term as a name of this food, or of its family.
 * The gate is the one reader of a food term (REM-212, `protocol/terms.ts`).
 */
const termNamesFood = (term: string, food: GateFood): boolean =>
  gateOf(asEviction(term), food, ANY_DAY).status === "incompatible";

/**
 * True when the gate reads the term as a name of this ingredient, or of its
 * family: its name, and its food record when it has one. The recipe check
 * (REM-195) asks it for a food of a text and for a food of a safety rule.
 */
export const termNamesIngredient = (
  term: string,
  ingredient: { name: string; food?: GateFood },
): boolean =>
  checkCompatibility(
    asEviction(term),
    { kind: "recipe", ingredients: [ingredient] },
    ANY_DAY,
  ).status === "incompatible";

/**
 * The reasons that stop each food of this patient: an exclusion that the gate
 * cannot read, or no answer on allergies or on intolerances. The gate gives
 * them for any item, so a probe with no food finds them.
 */
const blockersOf = (
  safety: PatientSafetyData,
  date: string,
): AllowedFoods["blockers"] => {
  const probe = checkCompatibility(safety, { kind: "text", text: "x" }, date);
  if (probe.status === "compatible") {
    return [];
  }
  const seen = new Set<string>();
  return probe.unknowns.flatMap((unknown) => {
    const key = `${unknown.kind}:${unknown.subject}`;
    if (!isBlocker(unknown.kind) || seen.has(key)) {
      return [];
    }
    seen.add(key);
    return [{ kind: unknown.kind, subject: unknown.subject }];
  });
};

type Marks = AllowedFoods["allowed"][number]["marks"];

const marksOf = (
  protocol: ResolvedProtocol,
  food: GuidelineFood,
  date: string,
): Marks => {
  // An unknown term marks nothing: it is never read as safe (D-30).
  const limit = protocol.frame.limits.find(
    (entry) => entry.status === "resolved" && termNamesFood(entry.term, food.gate),
  );
  const favour = limit
    ? undefined
    : protocol.optimisation.favours.find(
        (entry) =>
          entry.status === "resolved" && termNamesFood(entry.term, food.gate),
      );
  const silent = limit === undefined && favour === undefined;
  return {
    favour: favour?.term ?? null,
    limit: limit ? { term: limit.term, level: limit.level } : null,
    season: isInSeason(food.gate.name, date),
    guideline: silent ? guidelineOf(food) : null,
  };
};

/** The list of the foods that the patient can eat on the day. */
export const allowedFoods = (input: AllowedFoodsInput): AllowedFoods => {
  const { protocol, safety, foods, date } = input;
  const blockers = blockersOf(safety, date);
  if (blockers.length > 0) {
    return { date, status: "no-list", blockers, allowed: [], removed: [] };
  }
  const allowed: AllowedFoods["allowed"] = [];
  const removed: AllowedFoods["removed"] = [];
  for (const food of foods) {
    const verdict = gateOf(safety, food.gate, date);
    const base = { code: food.gate.code, name: food.gate.name };
    if (verdict.status === "compatible") {
      allowed.push({ ...base, marks: marksOf(protocol, food, date) });
      continue;
    }
    removed.push({
      ...base,
      reasons:
        verdict.status === "incompatible"
          ? verdict.reasons.map((reason) => ({
              source: reason.source,
              rule: reason.rule,
              pastEnd: reason.pastEnd === true,
            }))
          : [],
      unknowns: verdict.unknowns.map((unknown) => ({
        kind: unknown.kind,
        rule: unknown.rule ?? null,
      })),
    });
  }
  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name, "fr");
  return {
    date,
    status: "listed",
    blockers: [],
    allowed: allowed.sort(byName),
    removed: removed.sort(byName),
  };
};

const check = (
  id: AllowedFoodsCheck,
  passed: boolean,
  reason: string | null,
): RemiStageCheck => ({ id, result: passed ? "pass" : "fail", reason });

/**
 * The result of each check of the contract, read from the input and the
 * output. A reason is a code or a CIQUAL code, never a text of the patient.
 */
export const allowedFoodsChecks = (
  input: AllowedFoodsInput,
  output: AllowedFoods,
): RemiStageCheck[] => {
  const byCode = new Map(input.foods.map((food) => [food.gate.code, food]));
  const failing = (test: (entry: AllowedFoods["allowed"][number]) => boolean) =>
    output.allowed.filter((entry) => !test(entry)).map((entry) => entry.code);

  const notCompatible = failing((entry) => {
    const food = byCode.get(entry.code);
    return (
      food !== undefined &&
      gateOf(input.safety, food.gate, input.date).status === "compatible"
    );
  });
  const notConfirmed = failing((entry) => {
    const food = byCode.get(entry.code);
    return food?.gate.status === "confirmed" && food.gate.cookable;
  });
  const favourTerms = input.protocol.optimisation.favours.map((f) => f.term);
  const limitTerms = input.protocol.frame.limits.map((l) => l.term);
  const foreignMarks = failing(
    ({ marks }) =>
      (marks.favour === null || favourTerms.includes(marks.favour)) &&
      (marks.limit === null || limitTerms.includes(marks.limit.term)),
  );
  const loudGuidelines = failing(
    ({ marks }) =>
      marks.guideline === null || (marks.favour === null && marks.limit === null),
  );
  const reason = (codes: string[]) =>
    codes.length === 0 ? null : codes.slice(0, 10).join(",");
  return [
    check("gate-agrees", notCompatible.length === 0, reason(notCompatible)),
    check("confirmed-only", notConfirmed.length === 0, reason(notConfirmed)),
    check("marks-from-protocol", foreignMarks.length === 0, reason(foreignMarks)),
    check(
      "guidelines-where-silent",
      loudGuidelines.length === 0,
      reason(loudGuidelines),
    ),
  ];
};
