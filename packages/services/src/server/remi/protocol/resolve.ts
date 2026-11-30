/**
 * The resolved protocol — REM-212, D-30. One function gives the validated
 * protocol of a patient for a day, in five levels and the transversal items.
 * It is the one reader of the protocol: the suggestion of a meal, and later the
 * recipes, read this value and never the tables. It replaces the readers that
 * REM-56 (the directives) and REM-63 (the goals) proposed.
 *
 * The contract is `protocole/01-resoudre` of `@remi/agent`. This file is the
 * code of that step, and it is pure: the loader (`load.ts`) reads the database
 * and gives the reads to `resolveProtocol`.
 *
 * What comes from where:
 * - Live, from the patient: the allergies, the intolerances, the coeliac flag
 *   and the diet. They apply at the next resolution, with no new validation
 *   (D-30, REM-80).
 * - From the latest validated version: all the rest. A change of the working
 *   copy does not reach this value before the next validation.
 * - The energy is the validated calorie target, never REMI's estimate. A value
 *   that is not validated, or that is zero, is absent.
 * - A line of the breakdown that needs a decision of the practitioner and has
 *   none is absent.
 *
 * The order of precedence of a food term: a total eviction wins over a limit,
 * and a limit wins over a favour. A term that a stronger term removed is in
 * `overridden`, and the contradictions read it from there.
 */

import {
  RESOLVED_PROTOCOL_SCHEMA_VERSION,
  type ResolvedProtocol,
} from "@remi/agent";

import {
  checkCompatibility,
  type PatientSafetyData,
} from "../../../ai/compatibility";
import type { RemiStageCheck } from "../../../db/models/remi-run";
import { isLifestyleAdviceKey } from "../../../shared/lifestyle-advice";
import { mealSlotState, mealSlots } from "../../../shared/meal-configuration";
import {
  protocolSnapshotSchema,
  type ProtocolSnapshot,
} from "../../../shared/protocol-snapshot";
import { dietLabels } from "../../../shared/questionnaire";
import { safetyList, strictGlutenLabel } from "../../../shared/safety-highlights";
import { isTermResolved, termsOverlap } from "./terms";

/** The settings and the tastes of the patient (level 5). */
export type PatientPreferences = {
  cookingLevel: string | null;
  equipment: readonly string[];
  cuisines: readonly string[];
  /** The text of the patient. */
  tastes: readonly string[];
};

export const noPreferences: PatientPreferences = {
  cookingLevel: null,
  equipment: [],
  cuisines: [],
  tastes: [],
};

/**
 * What level 1 holds beyond the allergies and the evictions: the risk profile
 * that a practitioner enters and the contraindications. Nothing stores them
 * yet (REM-239 adds the risk profile), so the loader gives none.
 */
export type SafetyExtras = {
  riskFlags: readonly string[];
  reviewChoice: "full" | "sample" | null;
  contraindications: readonly string[];
};

export const noSafetyExtras: SafetyExtras = {
  riskFlags: [],
  reviewChoice: null,
  contraindications: [],
};

/** The latest validated version, as `getValidatedProtocol` gives it. */
export type ValidatedVersion = {
  versionNumber: number;
  validatedAt: Date;
  snapshot: ProtocolSnapshot;
};

export type ResolveProtocolInput = {
  /** `YYYY-MM-DD` at the practice. */
  date: string;
  /** Null when no version is validated: the value then has level 1 only. */
  validated: ValidatedVersion | null;
  /** The live declaration of the patient. Its evictions are not read here. */
  safety: PatientSafetyData;
  /** The note of the patient on the diet « Autre ». */
  dietNote: string | null;
  preferences?: PatientPreferences;
  safetyExtras?: SafetyExtras;
};

/** The recommendation categories that concern a meal (as before REM-212). */
const MEAL_CATEGORIES: readonly string[] = ["nutrition", "habit"];

const filled = (value: string | null | undefined) => (value ?? "").trim();

/** A level of the exclusions that conflicts with a preference of the patient. */
const LEVEL_ONE_SOURCES: readonly string[] = [
  "allergy",
  "intolerance",
  "coeliac",
  "eviction",
];

const exclusionsOf = (
  safety: PatientSafetyData,
  evictions: readonly {
    term: string;
    startsOn: string | null;
    endsOn: string | null;
    durable: boolean;
  }[],
) => {
  const allergies = safetyList("allergy", safety.noKnownAllergies, safety.allergens);
  const intolerances = safetyList(
    "intolerance",
    safety.noKnownIntolerances,
    safety.allergens,
  );
  const typed = safety.allergens
    .map((row) => filled(row.otherText))
    .filter((text) => text !== "");
  const ofList = (
    list: ReturnType<typeof safetyList>,
    prefix: string,
    kind: "allergy" | "intolerance",
  ): ResolvedProtocol["safety"]["exclusions"] =>
    list.state === "listed"
      ? list.items.map((item) => ({
          kind,
          label: `${prefix} : ${item}`,
          // The item holds the « Autre » text of the patient.
          freeText: typed.some((text) => item.includes(text)),
          startsOn: null,
          endsOn: null,
          durable: false,
        }))
      : [];
  return {
    exclusions: [
      ...ofList(allergies, "Allergie", "allergy"),
      ...ofList(intolerances, "Intolérance", "intolerance"),
      ...(safety.celiacDisease === true
        ? [
            {
              kind: "coeliac" as const,
              label: strictGlutenLabel.fr,
              freeText: false,
              startsOn: null,
              endsOn: null,
              durable: false,
            },
          ]
        : []),
      ...evictions.map((eviction) => ({
        kind: "eviction" as const,
        label: `Éviction totale demandée par le praticien : ${eviction.term.trim()}`,
        freeText: false,
        startsOn: eviction.startsOn,
        endsOn: eviction.durable ? null : eviction.endsOn,
        durable: eviction.durable,
      })),
    ],
    unanswered:
      allergies.state === "not_entered" || intolerances.state === "not_entered",
  };
};

const dietOf = (
  key: string | null,
  note: string | null,
): ResolvedProtocol["frame"]["diet"] => {
  if (key === null) {
    return { key: null, label: null, note: null };
  }
  const label = Object.hasOwn(dietLabels, key)
    ? dietLabels[key as keyof typeof dietLabels].fr
    : key;
  const text = filled(note);
  return { key, label, note: text === "" ? null : text };
};

const positive = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) && value > 0 ? value : null;

/**
 * The food terms after the precedence: an eviction over a limit over a favour.
 * The test is the one of the gate: the same food, or a food and its family.
 */
const foodTerms = (snapshot: ProtocolSnapshot) => {
  const directives = (kind: "favour" | "limit" | "exclude") =>
    snapshot.foodDirectives.filter((directive) => directive.kind === kind);
  const evicted = directives("exclude").map((directive) => directive.term);
  const overridden: ResolvedProtocol["overridden"] = [];

  const limits = directives("limit").filter((directive) => {
    const blocked = evicted.some((term) => termsOverlap(term, directive.term));
    if (blocked) {
      overridden.push({ term: directive.term, kind: "limit", by: "eviction" });
    }
    return !blocked;
  });
  const favours = directives("favour").filter((directive) => {
    if (evicted.some((term) => termsOverlap(term, directive.term))) {
      overridden.push({ term: directive.term, kind: "favour", by: "eviction" });
      return false;
    }
    if (limits.some((limit) => termsOverlap(limit.term, directive.term))) {
      overridden.push({ term: directive.term, kind: "favour", by: "limit" });
      return false;
    }
    return true;
  });
  return {
    evictions: directives("exclude"),
    limits: limits.map((directive) => ({
      term: directive.term,
      status: isTermResolved(directive.term)
        ? ("resolved" as const)
        : ("unknown" as const),
      level: directive.limitLevel,
    })),
    favours: favours.map((directive) => ({
      term: directive.term,
      status: isTermResolved(directive.term)
        ? ("resolved" as const)
        : ("unknown" as const),
    })),
    overridden,
  };
};

/**
 * Splits the tastes of the patient: a taste that a level 1 exclusion holds is
 * ignored (Jamie, 2026-11-30, Q7). The contradictions list it for the
 * practitioner.
 */
const preferencesOf = (
  preferences: PatientPreferences,
  safety: PatientSafetyData,
  evictions: PatientSafetyData["evictions"],
  date: string,
): ResolvedProtocol["preferences"] => {
  // The diet is level 2: a taste that the diet refuses is not a safety conflict.
  const level1: PatientSafetyData = { ...safety, diet: null, evictions };
  const kept: string[] = [];
  const ignored: ResolvedProtocol["preferences"]["ignored"] = [];
  for (const taste of preferences.tastes.map(filled).filter(Boolean)) {
    const verdict = checkCompatibility(
      level1,
      { kind: "text", text: taste },
      date,
    );
    const conflicts =
      verdict.status === "incompatible" &&
      verdict.reasons.some((reason) => LEVEL_ONE_SOURCES.includes(reason.source));
    if (conflicts) {
      ignored.push({ text: taste, reason: "conflicts_with_allergy" });
    } else {
      kept.push(taste);
    }
  }
  return {
    cookingLevel: preferences.cookingLevel,
    equipment: [...preferences.equipment],
    cuisines: [...preferences.cuisines],
    tastes: kept,
    ignored,
  };
};

/** The resolved protocol of a patient for a day. */
export const resolveProtocol = (
  input: ResolveProtocolInput,
): ResolvedProtocol => {
  const { date, validated, safety } = input;
  const snapshot = validated?.snapshot ?? null;
  const extras = input.safetyExtras ?? noSafetyExtras;
  const terms = snapshot ? foodTerms(snapshot) : null;
  const evictions =
    terms?.evictions.map((directive) => ({
      term: directive.term,
      startsOn: directive.startsOn,
      endsOn: directive.endsOn,
      durable: directive.durable,
    })) ?? [];
  const level1 = exclusionsOf(safety, evictions);
  const config = snapshot?.mealConfiguration;
  const calculation = (kind: "energy" | "protein") =>
    positive(
      snapshot?.calculations.find((row) => row.kind === kind)?.value,
    );
  const split = snapshot?.macroSplit;
  const [mainGoal, ...secondaryGoals] = snapshot?.goals ?? [];

  return {
    schemaVersion: RESOLVED_PROTOCOL_SCHEMA_VERSION,
    date,
    protocolVersion: validated
      ? {
          number: validated.versionNumber,
          validatedAt: validated.validatedAt.toISOString(),
        }
      : null,
    safety: {
      ...level1,
      riskProfile: {
        flags: [...extras.riskFlags],
        reviewChoice: extras.reviewChoice,
      },
      contraindications: [...extras.contraindications],
    },
    frame: {
      diet: dietOf(safety.diet, input.dietNote),
      instruction: snapshot?.instruction?.body ?? null,
      recommendations: (snapshot?.recommendations ?? [])
        .filter((row) => MEAL_CATEGORIES.includes(row.category))
        .map((row) => ({ title: row.title, detail: row.detail })),
      limits: terms?.limits ?? [],
      meals: config
        ? mealSlots.map((slot) => ({
            slot,
            state: mealSlotState(config, slot),
          }))
        : [],
      fasting: config?.fasting ?? null,
    },
    parameters: {
      energyKcal: calculation("energy"),
      proteinGrams: calculation("protein"),
      // A line that needs a decision and has none is absent.
      breakdown:
        split && (split.mode === "none" || split.decision === "applied")
          ? {
              mode: split.mode,
              carbohydratePct: split.carbohydratePct,
              fatPct: split.fatPct,
              proteinPct: split.proteinPct,
              orientation: split.orientation,
            }
          : null,
      mealOrientations: config
        ? mealSlots.flatMap((slot) => {
            const orientation = config.meals[slot].orientation;
            return orientation !== null && mealSlotState(config, slot) === "on"
              ? [{ slot, orientation }]
              : [];
          })
        : [],
    },
    optimisation: {
      mainGoal: mainGoal
        ? { title: mainGoal.title, detail: mainGoal.baseline }
        : null,
      secondaryGoals: secondaryGoals.map((goal) => ({
        title: goal.title,
        detail: goal.baseline,
      })),
      favours: terms?.favours ?? [],
    },
    // The settings of the patient apply with the declaration, validated or not.
    preferences: preferencesOf(
      input.preferences ?? noPreferences,
      safety,
      evictions.map((eviction) => ({
        term: eviction.term,
        startsOn: eviction.startsOn,
        endsOn: eviction.durable ? null : eviction.endsOn,
      })),
      date,
    ),
    transversal: {
      supplements: (snapshot?.supplements ?? []).map((row) => ({
        name: row.name,
        dose: row.dose,
        timing: row.timing,
        reason: row.reason,
      })),
      lifestyleAdvice: (snapshot?.recommendations ?? [])
        .filter(
          (row) => isLifestyleAdviceKey(row.category) || row.category === "activity",
        )
        .map((row) => ({
          category: row.category,
          title: row.title,
          detail: row.detail,
        })),
    },
    overridden: terms?.overridden ?? [],
  };
};

/** The checks of the contract of `protocole/01-resoudre`, in its order. */
export const PROTOCOL_CHECKS = [
  "snapshot-parses",
  "validated-only",
  "no-estimate",
  "terms-resolved",
] as const;

const result = (
  id: (typeof PROTOCOL_CHECKS)[number],
  passed: boolean,
  reason: string | null,
): RemiStageCheck => ({ id, result: passed ? "pass" : "fail", reason });

/**
 * The result of each check of the contract, read from the input and from the
 * output of `resolveProtocol`. A reason is a code, never a text.
 */
export const protocolChecks = (
  input: ResolveProtocolInput,
  output: ResolvedProtocol,
): RemiStageCheck[] => {
  const { validated } = input;
  const parses =
    validated === null ||
    protocolSnapshotSchema.safeParse(validated.snapshot).success;

  // No validated content may be there without a validated version, and a line
  // of the breakdown that needs a decision may be there only when decided.
  const split = validated?.snapshot.macroSplit;
  const hasContent =
    output.frame.recommendations.length > 0 ||
    output.frame.limits.length > 0 ||
    output.frame.instruction !== null ||
    output.parameters.energyKcal !== null ||
    output.parameters.proteinGrams !== null ||
    output.parameters.breakdown !== null ||
    output.optimisation.mainGoal !== null ||
    output.optimisation.favours.length > 0 ||
    output.transversal.supplements.length > 0;
  const undecidedKept =
    output.parameters.breakdown !== null &&
    split !== undefined &&
    split.mode !== "none" &&
    split.decision !== "applied";
  const validatedOnly =
    !undecidedKept && (validated !== null || !hasContent);

  const validatedEnergy = positive(
    validated?.snapshot.calculations.find((row) => row.kind === "energy")
      ?.value,
  );
  const noEstimate = output.parameters.energyKcal === validatedEnergy;

  const termsList = [...output.frame.limits, ...output.optimisation.favours];
  const unread = termsList.filter((entry) => entry.status === "unknown");
  const termsRead = termsList.every(
    (entry) =>
      (entry.status === "resolved") === isTermResolved(entry.term) &&
      (entry.status === "resolved" || entry.status === "unknown"),
  );

  return [
    result("snapshot-parses", parses, parses ? null : "snapshot_invalid"),
    result(
      "validated-only",
      validatedOnly,
      validatedOnly
        ? null
        : undecidedKept
          ? "breakdown_without_decision"
          : "content_without_version",
    ),
    result("no-estimate", noEstimate, noEstimate ? null : "energy_not_validated"),
    result(
      "terms-resolved",
      termsRead,
      termsRead
        ? unread.length === 0
          ? null
          : `unknown_terms:${unread.length}`
        : "status_not_set",
    ),
  ];
};
