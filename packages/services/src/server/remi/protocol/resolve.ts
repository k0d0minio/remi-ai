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
 * - Live, from the working copy: the total evictions that the practitioner has
 *   not validated yet. The stricter set wins (decision of 2026-12-01 relayed by the coordinator, Q8): they are
 *   in level 1 with `source: "live"`, next to the validated ones. Nothing else
 *   of the working copy is read.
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
import { foodDirectiveTermKey } from "../../../shared/food-directives";
import { isLifestyleAdviceKey } from "../../../shared/lifestyle-advice";
import { mealSlotState, mealSlots } from "../../../shared/meal-configuration";
import {
  protocolSnapshotSchema,
  type ProtocolSnapshot,
} from "../../../shared/protocol-snapshot";
import { dietLabels } from "../../../shared/questionnaire";
import {
  noRiskProfileEntry,
  riskFlagsOf,
  type RiskProfileEntry,
} from "../../../shared/risk-profile";
import { safetyList, strictGlutenLabel } from "../../../shared/safety-highlights";
import { isTermResolved, termCovers, termsOverlap } from "./terms";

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
 * (REM-239), the choice of review and the contraindications. The loader reads
 * the risk profile live from the file. The flags are taken on the date of the
 * protocol, so the age flag is right on every day. Nothing stores the choice
 * of review (REM-202) or the contraindications yet: they stay empty.
 */
export type SafetyExtras = {
  riskProfile: RiskProfileEntry;
  reviewChoice: "full" | "sample" | null;
  contraindications: readonly string[];
};

export const noSafetyExtras: SafetyExtras = {
  riskProfile: noRiskProfileEntry,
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

/**
 * One total eviction of level 1, with where it comes from: `validated` is a
 * directive of the latest validated version, `live` is a directive of the
 * working copy that the practitioner has not validated yet (decision of 2026-12-01 relayed by the coordinator,
 * Q8: the stricter set wins, so a live eviction applies at once).
 */
type EvictionEntry = {
  term: string;
  startsOn: string | null;
  /** Null for a durable eviction. */
  endsOn: string | null;
  durable: boolean;
  source: "validated" | "live";
};

/**
 * The live evictions that the validated version does not have. An eviction is
 * the same when its term reads the same and its period is the same. One that
 * has the same term and another period is kept: both apply, and the gate reads
 * the two.
 */
const liveOnlyEvictions = (
  live: PatientSafetyData["evictions"],
  validated: readonly EvictionEntry[],
): EvictionEntry[] =>
  live
    .filter(
      (eviction) =>
        !validated.some(
          (known) =>
            foodDirectiveTermKey(known.term) ===
              foodDirectiveTermKey(eviction.term) &&
            known.startsOn === eviction.startsOn &&
            known.endsOn === eviction.endsOn,
        ),
    )
    .map((eviction) => ({
      term: eviction.term,
      startsOn: eviction.startsOn,
      endsOn: eviction.endsOn,
      durable: eviction.endsOn === null,
      source: "live" as const,
    }));

const exclusionsOf = (
  safety: PatientSafetyData,
  evictions: readonly EvictionEntry[],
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
          source: "patient" as const,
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
              source: "patient" as const,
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
        source: eviction.source,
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
 *
 * - An eviction removes a limit or a favour only when it covers it: the same
 *   food, or a family that holds it. A narrow eviction (« fromage ») leaves a
 *   broad limit (« produits laitiers ») in place.
 * - A live eviction (not validated yet) removes them as a validated one does,
 *   with `by: "live-eviction"`. The contradictions read `by: "eviction"` only:
 *   a protocol that is not validated contradicts itself on nothing.
 * - A limit removes a favour that it touches, in either direction. The favours
 *   are compared with every limit of the version, also with one that an
 *   eviction removed: a limit that an eviction removes still names what the
 *   practitioner wants to limit.
 */
const foodTerms = (
  snapshot: ProtocolSnapshot,
  liveEvicted: readonly string[],
) => {
  const directives = (kind: "favour" | "limit" | "exclude") =>
    snapshot.foodDirectives.filter((directive) => directive.kind === kind);
  const evicted = directives("exclude").map((directive) => directive.term);
  const allLimits = directives("limit");
  const overridden: ResolvedProtocol["overridden"] = [];
  const evictionOf = (term: string) => {
    if (evicted.some((eviction) => termCovers(eviction, term))) {
      return "eviction" as const;
    }
    return liveEvicted.some((eviction) => termCovers(eviction, term))
      ? ("live-eviction" as const)
      : null;
  };

  const limits = allLimits.filter((directive) => {
    const by = evictionOf(directive.term);
    if (by !== null) {
      overridden.push({ term: directive.term, kind: "limit", by });
      return false;
    }
    return true;
  });
  const favours = directives("favour").filter((directive) => {
    const by = evictionOf(directive.term);
    if (by !== null) {
      overridden.push({ term: directive.term, kind: "favour", by });
      return false;
    }
    if (allLimits.some((limit) => termsOverlap(limit.term, directive.term))) {
      overridden.push({ term: directive.term, kind: "favour", by: "limit" });
      return false;
    }
    return true;
  });
  return {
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

/** The total evictions of level 1: the validated ones, and the live ones. */
const evictionSets = (input: ResolveProtocolInput) => {
  const validatedEvictions: EvictionEntry[] =
    input.validated?.snapshot.foodDirectives
      .filter((directive) => directive.kind === "exclude")
      .map((directive) => ({
        term: directive.term,
        startsOn: directive.startsOn,
        endsOn: directive.durable ? null : directive.endsOn,
        durable: directive.durable,
        source: "validated" as const,
      })) ?? [];
  // The stricter set wins (Q8): the live evictions that the version has not
  // got apply too, with no new validation.
  const liveEvictions = liveOnlyEvictions(
    input.safety.evictions,
    validatedEvictions,
  );
  return { validatedEvictions, liveEvictions };
};

/**
 * Level 1 and the diet of the resolved protocol, in the form that the
 * compatibility gate reads (REM-196): the declaration of the patient, and the
 * total evictions of the validated version and of the working copy. A step
 * after the protocol gives this to the gate, so the gate reads the same
 * evictions as the resolved protocol.
 */
export const gateSafetyOf = (input: ResolveProtocolInput): PatientSafetyData => {
  const { validatedEvictions, liveEvictions } = evictionSets(input);
  return {
    ...input.safety,
    evictions: [...validatedEvictions, ...liveEvictions].map((eviction) => ({
      term: eviction.term,
      startsOn: eviction.startsOn,
      endsOn: eviction.endsOn,
    })),
  };
};

/** The resolved protocol of a patient for a day. */
export const resolveProtocol = (
  input: ResolveProtocolInput,
): ResolvedProtocol => {
  const { date, validated, safety } = input;
  const snapshot = validated?.snapshot ?? null;
  const extras = input.safetyExtras ?? noSafetyExtras;
  const { validatedEvictions, liveEvictions } = evictionSets(input);
  const terms = snapshot
    ? foodTerms(
        snapshot,
        liveEvictions.map((eviction) => eviction.term),
      )
    : null;
  const evictions = [...validatedEvictions, ...liveEvictions];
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
        flags: riskFlagsOf(extras.riskProfile, date),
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
        endsOn: eviction.endsOn,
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

  // The two targets must come from a row that the practitioner validated: a
  // value with no such row (an estimate, a default) fails the check. The rows
  // of the snapshot are the validated ones, and each has its date.
  const fromValidatedRow = (kind: "energy" | "protein", value: number | null) =>
    value === null ||
    (validated?.snapshot.calculations ?? []).some(
      (row) =>
        row.kind === kind && row.value === value && row.validatedAt !== "",
    );
  const noEstimate =
    fromValidatedRow("energy", output.parameters.energyKcal) &&
    fromValidatedRow("protein", output.parameters.proteinGrams);

  // Each term of the validated version has to be in the output, or in the list
  // of the terms that a stronger term removed. A term that is lost is a food
  // that REMI forgot, and it is never read as safe.
  const termsOut = new Set(
    [
      ...output.frame.limits.map((entry) => entry.term),
      ...output.optimisation.favours.map((entry) => entry.term),
      ...output.overridden.map((entry) => entry.term),
    ].map(foodDirectiveTermKey),
  );
  const lost = (validated?.snapshot.foodDirectives ?? []).filter(
    (directive) =>
      directive.kind !== "exclude" &&
      !termsOut.has(foodDirectiveTermKey(directive.term)),
  );
  const unread = [
    ...output.frame.limits,
    ...output.optimisation.favours,
  ].filter((entry) => entry.status === "unknown");
  const termsRead = lost.length === 0;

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
    result("no-estimate", noEstimate, noEstimate ? null : "target_not_validated"),
    result(
      "terms-resolved",
      termsRead,
      termsRead
        ? unread.length === 0
          ? null
          : `unknown_terms:${unread.length}`
        : `term_lost:${lost.length}`,
    ),
  ];
};
