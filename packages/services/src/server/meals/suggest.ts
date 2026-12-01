/**
 * REMI's answer to a planned meal — REM-102, story 28, D-6, D-16 and D-30.
 *
 * `suggestPlannedMeal` loads the patient's data and calls
 * `buildMealSuggestion`, which has no database call for its data: the unit
 * tests give it the data and a fake provider.
 *
 * The flow is `meal` of `@remi/agent` (REM-212). A run has four stages, each
 * with a contract and a row in the journal when the run has one:
 * 1. `protocole/01-resoudre`: the resolved protocol of the patient for the day,
 *    in five levels (`server/remi/protocol`). The service reads no table of the
 *    protocol of its own.
 * 2. `protocole/02-contradictions`: the contradictions of the protocol. They
 *    stop nothing here: with no calorie target the suggestion works with
 *    level 1 and the frame (Jamie, 2026-11-30, Q6).
 * 3. `meal/01-suggest`: the model call. It gets the whole resolved protocol.
 * 4. `meal/02-control`: the checks in code on the reply, below. Each check has
 *    an id of the contract and a result in the journal.
 *
 * The safety decisions are in code, never in the model (D-16):
 * - The compatibility gate reads the patient's meal first. A part of the meal
 *   that holds an excluded food is an alert, and the alerts need no model:
 *   they are in the answer when the generation fails too. A part that can
 *   hold an excluded food (a trace) is named too, and never as safe.
 * - The gate reads the model's proposal after the generation. Only a food
 *   that the gate confirms as `compatible` is shown. An unknown composition
 *   is never shown as safe (D-30).
 * - A good point that names an excluded food is dropped.
 * - An improvement must serve one validated item of the protocol. With no
 *   validated version, no improvement is shown: REMI gives no recommendation
 *   of its own.
 *
 * What the suggestion does with each parameter of the protocol is REM-213. This
 * file gives the model the whole resolved protocol, and the checks are the
 * checks of REM-103.
 *
 * The gate and the prompt read the same evictions: the validated ones and the
 * live ones of the working copy, the stricter set (decision of 2026-12-01
 * relayed by the coordinator, Q8). The resolved protocol marks the source of
 * each eviction.
 *
 * The seam writes the log line of the call (step, role, model, duration,
 * outcome). This file writes one more line with the statuses only. No line
 * holds the meal, the prompt or the reply, and no row of the journal does.
 *
 * The second suggestion (REM-103): `suggestAnotherMeal` runs the same
 * generation with the refused improvement, and the same gate reads the reply.
 * A reply that names the refused food again is not shown. The patient gets one
 * second suggestion for a meal: `retry-ticket.ts` and `claimMealRetry` say how
 * the server holds that limit with no new table.
 *
 * The confirmed meal (REM-234). The patient confirms « J'ai compris : … »
 * first (`server/saisie`). The suggestion then reads the confirmed items, not
 * the text: the gate reads each item by its food of the base, and an unknown
 * item as an unknown ingredient, never as safe (D-30). For a patient with an
 * exclusion, an unknown item is named in `unchecked`. The model reads the
 * names of the confirmed items. The run takes the step `saisie/05-relire`
 * before the protocol, so the journal keeps the patient's confirmation.
 *
 * Not here: a record of the patient's answer, and the clarifying question.
 */

import {
  RESOLVED_PROTOCOL_SCHEMA_VERSION,
  mealControl,
  mealSuggestion,
  mealSuggestionBasis,
  review,
  type MealControlOutput,
  type NormalizedItem,
  type UnderstoodItem,
  type MealPromptContext,
  type MealSuggestionReply,
} from "@remi/agent";

import {
  checkCompatibility,
  mayBeShown,
  type CompatibilityReason,
  type CompatibilitySource,
  type GateFood,
  type PatientSafetyData,
} from "../../ai/compatibility";
import type { Actor } from "../../db/models/actor";
import type { MealEntry } from "../../db/models/meal-entry";
import type { RemiRunTrigger, RemiStageCheck } from "../../db/models/remi-run";
import { gateFoodsByCode } from "../../db/services/food-records";
import {
  confirmMealReading,
  getMealReading,
} from "../../db/services/meal-readings";
import { claimMealRetry, getMealEntry } from "../../db/services/meal-entries";
import { careConsentInForce } from "../../db/services/patient-consents";
import { todayAtPractice } from "../../shared/format";
import type {
  MealAlert,
  MealAnswer,
  MealImprovement,
  MealSuggestion,
  RefusedImprovement,
} from "../../shared/meal-suggestion";
import { err, ok, type Result } from "../../shared/result";
import { startFlow, stepModel } from "../agent/runner";
import { env } from "../env";
import {
  loadProtocolSources,
  type ProtocolSources,
} from "../remi/protocol/load";
import type {
  PatientPreferences,
  SafetyExtras,
  ValidatedVersion,
} from "../remi/protocol/resolve";
import { runProtocolStages } from "../remi/protocol/stages";
import { recordFoodId } from "../saisie/link";
import { reviewAnswer, reviewSummary } from "../saisie/review";
import {
  MEAL_RETRY_TTL_SECONDS,
  readMealRetry,
  signMealRetry,
} from "./retry-ticket";
import type { Id } from "../../types";

/** Story 28: an answer in under 15 seconds, or the page says there is none. */
export const MEAL_SUGGESTION_TIMEOUT_MS = 15_000;

const GOOD_POINTS_MAX = 3;
const GOOD_POINT_MAX_LENGTH = 200;
const FOOD_MAX_LENGTH = 60;
const EXPLANATION_MAX_LENGTH = 300;
const TO_CHECK_MAX = 5;

/**
 * The checks of the contract of `meal/02-control`, in its order. The code
 * reports one result for each, and the runner refuses any other list.
 */
export const MEAL_CONTROL_CHECKS = [
  "good-points-valid",
  "to-check-flagged-by-gate",
  "improvement-has-basis",
  "improvement-text-valid",
  "improvement-passes-gate",
  "explanation-adds-no-exclusion",
  "improvement-is-new",
] as const;

type MealControlCheck = (typeof MEAL_CONTROL_CHECKS)[number];

export type MealSuggestionInput = {
  /** The planned meal, as stored. */
  meal: string;
  /**
   * The meal that the patient confirmed (REM-234). Set: the gate and the
   * prompt read these items, and not the text. Unset: the text, as before.
   */
  confirmed?: readonly NormalizedItem[];
  /** What the gate reads for each CIQUAL food of `confirmed`, by its code. */
  gateFoods?: ReadonlyMap<string, GateFood>;
  /**
   * The confirmation of the patient, to write as the step `saisie/05-relire`
   * of this run. Set for the first suggestion after « C'est bien ça » only.
   */
  review?: {
    understood: readonly UnderstoodItem[];
    answer: unknown;
    checks: readonly RemiStageCheck[];
  };
  /** The patient's declaration and the evictions in force: the gate reads them. */
  safety: PatientSafetyData;
  /** The patient's note on the diet « Autre ». */
  dietNote: string | null;
  /**
   * The latest validated version, or null when none is validated. The resolved
   * protocol is built from it and from `safety`.
   */
  validated: ValidatedVersion | null;
  /** The settings of the patient (level 5). Unset: none. */
  preferences?: PatientPreferences;
  /** The risk profile and the contraindications (level 1). Unset: none. */
  safetyExtras?: SafetyExtras;
  /** `YYYY-MM-DD` at the practice. */
  today: string;
  /**
   * The model of the role `fast`, as `suggestPlannedMeal` read it from the
   * settings. Unset: the seam uses the code default of the role.
   */
  model?: string;
  timeoutMs?: number;
  /**
   * The improvement that the patient refused (REM-103). Set for the second
   * suggestion only.
   */
  refused?: RefusedImprovement;
  /**
   * Set: the run writes its journal for this patient (REM-212). Unset: no row,
   * as in a unit test of the checks.
   */
  journal?: { patientId: Id; protocolVersionId: Id | null };
  /** What started the run. Default: `patient`. */
  trigger?: RemiRunTrigger;
  /**
   * The journal is written after the answer, and the answer does not wait for
   * it. This hook gets the promise of that write, so the caller can keep the
   * process alive until it ends (`after()` of Next.js on Vercel). The promise
   * never rejects. Unset: the write goes on with nobody waiting for it.
   */
  keepAlive?: (journal: Promise<void>) => void;
};

/** What the callers of the service can give to a suggestion. */
export type MealSuggestionOptions = Pick<MealSuggestionInput, "keepAlive">;

/* ───────────────────────── the patient's meal ───────────────────────── */

/** D-30: level 1 first, then the declared diet. */
const SOURCE_ORDER: readonly CompatibilitySource[] = [
  "allergy",
  "intolerance",
  "coeliac",
  "eviction",
  "diet",
];

const byPriority = (a: CompatibilitySource, b: CompatibilitySource) =>
  SOURCE_ORDER.indexOf(a) - SOURCE_ORDER.indexOf(b);

const ruleKey = (reason: CompatibilityReason) =>
  `${reason.source}:${reason.rule}`;

/** The parts of a typed meal: « spaghetti, parmesan et salade » has three. */
const mealParts = (meal: string) =>
  meal
    .split(/[,;\n]+|\s+(?:et|avec)\s+/i)
    .map((part) => part.trim())
    .filter((part) => part !== "");

/**
 * The exclusions that a text names. A text is never `compatible` for the gate:
 * this reads only the reasons of an `incompatible` result.
 */
const reasonsIn = (
  safety: PatientSafetyData,
  text: string,
  today: string,
): CompatibilityReason[] => {
  const result = checkCompatibility(safety, { kind: "text", text }, today);
  return result.status === "incompatible" ? result.reasons : [];
};

const TRACE_KINDS: readonly string[] = ["possible_trace", "cross_contamination"];

/**
 * True when the gate itself flags a food that the model named: the food holds
 * an exclusion, or can hold one. The model's doubt alone is not a warning
 * (REM-103): on 2026-11-20 the model named rice as a source of gluten.
 */
const gateFlags = (safety: PatientSafetyData, food: string, today: string) => {
  const result = checkCompatibility(safety, { kind: "text", text: food }, today);
  return (
    result.status === "incompatible" ||
    (result.status === "uncertain" &&
      result.unknowns.some((unknown) => TRACE_KINDS.includes(unknown.kind)))
  );
};

/** Words that do not make two foods different. */
const FOOD_STOP_WORDS: ReadonlySet<string> = new Set([
  "a",
  "au",
  "aux",
  "d",
  "de",
  "des",
  "du",
  "en",
  "et",
  "l",
  "la",
  "le",
  "les",
  "un",
  "une",
]);

/** The words of a food: no case, no accent, no plural mark, no article. */
const foodWords = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== "" && !FOOD_STOP_WORDS.has(word))
    .map((word) => (word.length > 3 ? word.replace(/[sx]$/, "") : word));

/** True when `text` has each word of `food`. An empty food is in no text. */
export const namesFood = (text: string, food: string) => {
  const words = new Set(foodWords(text));
  const wanted = foodWords(food);
  return wanted.length > 0 && wanted.every((word) => words.has(word));
};

/**
 * True when two names are the same food, or one is a variant of the other:
 * « courgette » and « des courgettes grillées ». It errs towards « same »: a
 * second suggestion must be a different one (story 28).
 */
export const sameFood = (a: string, b: string) =>
  namesFood(a, b) || namesFood(b, a);

const mealAlerts = (safety: PatientSafetyData, meal: string, today: string) => {
  const alerts: MealAlert[] = [];
  const traces: string[] = [];
  const rules = new Set<string>();
  for (const part of mealParts(meal)) {
    const result = checkCompatibility(
      safety,
      { kind: "text", text: part },
      today,
    );
    const reasons = result.status === "incompatible" ? result.reasons : [];
    const [first] = reasons.map((reason) => reason.source).sort(byPriority);
    if (first !== undefined) {
      alerts.push({ food: part, source: first });
    } else if (
      result.status === "uncertain" &&
      result.unknowns.some((unknown) => TRACE_KINDS.includes(unknown.kind))
    ) {
      traces.push(part);
    }
    for (const reason of reasons) {
      rules.add(ruleKey(reason));
    }
  }
  // The split can cut a term of several words. The whole text is read too, and
  // an exclusion that no part showed is an alert on the whole meal.
  const missed = reasonsIn(safety, meal, today).filter(
    (reason) => !rules.has(ruleKey(reason)),
  );
  const [missedSource] = missed.map((reason) => reason.source).sort(byPriority);
  if (missedSource !== undefined) {
    alerts.push({ food: meal.trim(), source: missedSource });
  }
  for (const reason of missed) {
    rules.add(ruleKey(reason));
  }
  alerts.sort((a, b) => byPriority(a.source, b.source));
  return { alerts, traces, rules };
};

const UNCHECKED_KINDS: readonly string[] = [
  "unknown_ingredient",
  "unconfirmed_food",
];

/** The CIQUAL code of a food id of the base, or null for a food of the lexicon. */
const recordCode = (id: string) => {
  const prefix = recordFoodId("");
  return id.startsWith(prefix) ? id.slice(prefix.length) : null;
};

/**
 * The gate on each confirmed item (REM-234). A food of the lexicon is read by
 * its name in the lexicon, a CIQUAL food by its record, and an unknown item by
 * the words of the patient: the gate knows none of them, so the item is
 * `uncertain`, never safe (D-30). The alert names the item in the patient's
 * own words.
 */
const itemAlerts = (
  safety: PatientSafetyData,
  items: readonly NormalizedItem[],
  gateFoods: ReadonlyMap<string, GateFood>,
  today: string,
) => {
  const alerts: MealAlert[] = [];
  const traces: string[] = [];
  const unchecked: string[] = [];
  const rules = new Set<string>();
  for (const item of items) {
    const code = item.food ? recordCode(item.food.id) : null;
    const gateFood = code === null ? undefined : gateFoods.get(code);
    const ingredient =
      item.food === null
        ? { name: item.written }
        : gateFood
          ? { name: item.food.name, food: gateFood }
          : { name: code === null ? item.food.name : item.written };
    const result = checkCompatibility(
      safety,
      { kind: "recipe", ingredients: [ingredient] },
      today,
    );
    const reasons = result.status === "incompatible" ? result.reasons : [];
    const [first] = reasons.map((reason) => reason.source).sort(byPriority);
    const unknowns = result.status === "compatible" ? [] : result.unknowns;
    if (first !== undefined) {
      alerts.push({ food: item.written, source: first });
    } else if (unknowns.some((unknown) => TRACE_KINDS.includes(unknown.kind))) {
      traces.push(item.written);
    } else if (unknowns.some((unknown) => UNCHECKED_KINDS.includes(unknown.kind))) {
      unchecked.push(item.written);
    }
    for (const reason of reasons) {
      rules.add(ruleKey(reason));
    }
  }
  alerts.sort((a, b) => byPriority(a.source, b.source));
  return { alerts, traces, unchecked, rules };
};

/**
 * The meal as the model reads it after a confirmation: the name of each food
 * of the base, with the quantity that the patient wrote. An unknown item keeps
 * the words of the patient and says that REMI did not read it.
 */
export const confirmedMealText = (items: readonly NormalizedItem[]) =>
  items
    .map((item) =>
      [
        item.quantity ?? "",
        item.food === null
          ? `${item.written} (terme non reconnu par REMI)`
          : item.food.name,
      ]
        .join(" ")
        .trim(),
    )
    .join(", ");

const UNRESTRICTED_DIETS: readonly (string | null)[] = [
  null,
  "none",
  "omnivore",
  "flexitarian",
];

/** True when the patient has an exclusion, or an answer is missing. */
const hasSafetyConcern = (safety: PatientSafetyData) =>
  safety.allergens.length > 0 ||
  safety.evictions.length > 0 ||
  safety.celiacDisease === true ||
  safety.noKnownAllergies !== true ||
  safety.noKnownIntolerances !== true ||
  !UNRESTRICTED_DIETS.includes(safety.diet);

/* ───────────────────────── the reply, checked in code ───────────────────────── */

/** One line of text within the limit, or null. */
const clean = (value: string | null, max: number) => {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  return text === "" || text.length > max ? null : text;
};

/**
 * The result of each check of the contract of `meal/02-control`. A check that
 * no path of the code reached is `pass` with the reason `not_applicable`. A
 * failed check keeps its first reason. A reason is a code: no food name and no
 * text of the patient or of the model (REM-212).
 */
const createCheckLog = () => {
  const found = new Map<
    MealControlCheck,
    { passed: boolean; reason: string | null }
  >();
  return {
    pass: (id: MealControlCheck, reason: string | null = null) => {
      if (!found.has(id)) {
        found.set(id, { passed: true, reason });
      }
    },
    fail: (id: MealControlCheck, reason: string) => {
      if (found.get(id)?.passed !== false) {
        found.set(id, { passed: false, reason });
      }
    },
    results: (): RemiStageCheck[] =>
      MEAL_CONTROL_CHECKS.map((id) => {
        const entry = found.get(id);
        if (entry === undefined) {
          return { id, result: "pass", reason: "not_applicable" };
        }
        return {
          id,
          result: entry.passed ? "pass" : "fail",
          reason: entry.reason,
        };
      }),
  };
};

type CheckLog = ReturnType<typeof createCheckLog>;

type Checks = {
  safety: PatientSafetyData;
  today: string;
  alerts: readonly MealAlert[];
  /** The exclusions that the patient's own meal names. */
  mealRules: ReadonlySet<string>;
  basis: ReadonlyMap<string, string>;
  /** The parts of the meal that an alert or a trace line shows already. */
  shownParts: readonly string[];
  refused: RefusedImprovement | null;
  log: CheckLog;
};

/**
 * A withheld improvement, with the reason in the server log. The reason is a
 * code: no food name and no text of the patient or of the model.
 */
type WithheldReason =
  | "flagged_with_no_proposal"
  | "basis_not_in_prompt"
  | "text_missing_or_too_long"
  | "gate_refused_food"
  | "sentence_names_other_exclusion";

const withheld = (reason: WithheldReason): MealImprovement => {
  console.info(JSON.stringify({ event: "meal.suggestion.withheld", reason }));
  return { status: "withheld" };
};

const checkedImprovement = (
  reply: MealSuggestionReply,
  flagged: boolean,
  checks: Checks,
): MealImprovement => {
  const { safety, today, alerts, mealRules, basis, log } = checks;
  const hasAlert = alerts.length > 0;
  const proposal = reply.improvement;

  if (proposal === null) {
    if (hasAlert) {
      return { status: "address_alert" };
    }
    if (basis.size === 0) {
      return { status: "no_protocol" };
    }
    return flagged
      ? withheld("flagged_with_no_proposal")
      : { status: "aligned" };
  }
  // No validated item, or an item that the prompt did not hold: REMI would
  // speak in its own name. Nothing is shown.
  if (basis.size === 0) {
    log.fail("improvement-has-basis", "no_validated_item");
    return hasAlert ? { status: "address_alert" } : { status: "no_protocol" };
  }
  const served = basis.get(proposal.basis.replace(/[[\]\s]/g, ""));
  if (served === undefined) {
    log.fail("improvement-has-basis", "basis_not_in_prompt");
    return hasAlert
      ? { status: "address_alert" }
      : withheld("basis_not_in_prompt");
  }
  log.pass("improvement-has-basis");
  // The excluded food comes first (D-30, level 1): one more food does not
  // answer it.
  if (hasAlert && proposal.kind === "add") {
    return { status: "address_alert" };
  }
  const food = clean(proposal.food, FOOD_MAX_LENGTH);
  const explanation = clean(proposal.explanation, EXPLANATION_MAX_LENGTH);
  const replaces =
    proposal.kind === "replace"
      ? clean(proposal.replaces, FOOD_MAX_LENGTH)
      : null;
  if (
    food === null ||
    explanation === null ||
    (proposal.kind === "replace" && replaces === null)
  ) {
    log.fail("improvement-text-valid", "text_missing_or_too_long");
    return hasAlert
      ? { status: "address_alert" }
      : withheld("text_missing_or_too_long");
  }
  log.pass("improvement-text-valid");
  // The gate on the proposed food. `uncertain` is hidden as `incompatible` is.
  if (proposal.kind !== "remove") {
    const verdict = checkCompatibility(
      safety,
      { kind: "recipe", ingredients: [{ name: food }] },
      today,
    );
    if (!mayBeShown(verdict)) {
      log.fail("improvement-passes-gate", `gate_${verdict.status}`);
      return withheld("gate_refused_food");
    }
    log.pass("improvement-passes-gate");
  }
  // The sentence can name an excluded food of the patient's own meal
  // (« remplace les spaghetti »). It must name no other excluded food.
  const introduced = reasonsIn(safety, explanation, today).some(
    (reason) => !mealRules.has(ruleKey(reason)),
  );
  if (introduced) {
    log.fail("explanation-adds-no-exclusion", "sentence_names_other_exclusion");
    return withheld("sentence_names_other_exclusion");
  }
  log.pass("explanation-adds-no-exclusion");
  // After the gate: a safety status comes before this one.
  if (checks.refused !== null) {
    if (sameFood(food, checks.refused.food)) {
      log.fail("improvement-is-new", "repeats_refused");
      return { status: "repeated" };
    }
    log.pass("improvement-is-new");
  }
  return {
    status: "shown",
    kind: proposal.kind,
    food,
    replaces,
    // The page writes the action from `kind`, `food` and `replaces`. A
    // sentence that names the food says the improvement a second time.
    explanation: namesFood(explanation, food) ? null : explanation,
    basis: served,
  };
};

const checkedAnswer = (
  reply: MealSuggestionReply,
  checks: Checks,
): MealAnswer => {
  if (!reply.understood) {
    return { status: "unclear" };
  }
  const named = reply.excludedFound
    .map((food) => clean(food, FOOD_MAX_LENGTH))
    .filter((food): food is string => food !== null);
  // The gate is the one authority: the model adds no warning of its own. A
  // food that the model names and that the gate does not flag is ignored. That
  // is the normal case (the model named rice as a source of gluten), so the
  // check passes and the reason says how many were ignored.
  const flaggedByGate = named.filter((food) =>
    gateFlags(checks.safety, food, checks.today),
  );
  checks.log.pass(
    "to-check-flagged-by-gate",
    flaggedByGate.length < named.length
      ? `ignored:${named.length - flaggedByGate.length}`
      : null,
  );
  const toCheck = flaggedByGate
    // An alert or a trace line names this part already.
    .filter((food) => !checks.shownParts.some((part) => sameFood(part, food)))
    .slice(0, TO_CHECK_MAX);
  const goodPoints = reply.goodPoints
    .map((point) => clean(point, GOOD_POINT_MAX_LENGTH))
    .filter((point): point is string => point !== null)
    // No praise for an excluded food.
    .filter(
      (point) => reasonsIn(checks.safety, point, checks.today).length === 0,
    )
    .slice(0, GOOD_POINTS_MAX);
  const dropped = reply.goodPoints.length - goodPoints.length;
  if (dropped > 0) {
    checks.log.fail("good-points-valid", `dropped:${dropped}`);
  } else {
    checks.log.pass("good-points-valid");
  }
  return {
    status: "answered",
    toCheck,
    goodPoints,
    improvement: checkedImprovement(reply, toCheck.length > 0, checks),
  };
};

/** The output of the step `meal/02-control`, from the answer that it checked. */
const controlOutputOf = (answer: MealAnswer): MealControlOutput => {
  if (answer.status !== "answered") {
    return {
      status: "unclear",
      toCheck: [],
      goodPoints: [],
      improvement: null,
    };
  }
  const { improvement } = answer;
  return {
    status: "answered",
    toCheck: answer.toCheck,
    goodPoints: answer.goodPoints,
    improvement: {
      status: improvement.status,
      kind: improvement.status === "shown" ? improvement.kind : null,
      food: improvement.status === "shown" ? improvement.food : null,
      replaces: improvement.status === "shown" ? improvement.replaces : null,
      explanation:
        improvement.status === "shown" ? improvement.explanation : null,
      basis: improvement.status === "shown" ? improvement.basis : null,
    },
  };
};

/**
 * What the journal keeps of the reply of the model: a status and counts. The
 * reply has sentences that can quote the meal, so none is stored (REM-212).
 */
const replySummary = (reply: MealSuggestionReply) => ({
  understood: reply.understood,
  excludedFound: reply.excludedFound.length,
  goodPoints: reply.goodPoints.length,
  improvement:
    reply.improvement === null ? null : { kind: reply.improvement.kind },
});

/** What the journal keeps of the checked answer: statuses and counts. */
const answerSummary = (answer: MealAnswer) =>
  answer.status === "answered"
    ? {
        status: answer.status,
        toCheck: answer.toCheck.length,
        goodPoints: answer.goodPoints.length,
        improvement: answer.improvement.status,
      }
    : { status: answer.status };

const within = async <T>(work: Promise<T>, ms: number): Promise<T | null> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
};

/**
 * The answer from data that the caller loaded. It never throws for a failed
 * generation: the answer is then `unavailable`, with the alerts of the gate.
 *
 * The stages are the steps of the flow `meal` (REM-212). With `input.journal`
 * the run writes its rows: the stages of the protocol, the call of the model
 * and the checks in code. A journal that fails changes nothing for the patient.
 */
export const buildMealSuggestion = async (
  input: MealSuggestionInput,
): Promise<MealSuggestion> => {
  const { safety, today } = input;
  const confirmed = input.confirmed ?? null;
  const meal = confirmed === null ? input.meal : confirmedMealText(confirmed);
  const { alerts, traces, rules, unchecked } =
    confirmed === null
      ? { ...mealAlerts(safety, input.meal, today), unchecked: [] as string[] }
      : itemAlerts(safety, confirmed, input.gateFoods ?? new Map(), today);

  const flow = startFlow("meal", {
    uses: ["protocole", "saisie"],
    ...(input.journal
      ? {
          journal: {
            patientId: input.journal.patientId,
            protocolVersionId: input.journal.protocolVersionId,
            trigger: input.trigger ?? "patient",
            versions: {
              protocol: input.validated?.versionNumber ?? null,
              resolvedProtocolSchema: RESOLVED_PROTOCOL_SCHEMA_VERSION,
            },
          },
        }
      : {}),
  });

  // The patient's confirmation of the meal (REM-234), before the protocol.
  if (input.review && confirmed !== null) {
    const { understood, answer, checks } = input.review;
    await flow.runCode(review, { understood, answer }, () => ({
      output: { items: [...confirmed] },
      checks,
      kept: reviewSummary(confirmed),
    }));
  }

  // Stages 1 and 2: the protocol, resolved once. The prompt reads this value
  // and no other source of the protocol.
  const { resolved } = await runProtocolStages(flow, {
    date: today,
    validated: input.validated,
    safety,
    dietNote: input.dietNote,
    ...(input.preferences === undefined
      ? {}
      : { preferences: input.preferences }),
    ...(input.safetyExtras === undefined
      ? {}
      : { safetyExtras: input.safetyExtras }),
  });

  // The inputs that the contract of the step names, and no other.
  const inputs: MealPromptContext = {
    meal,
    protocol: resolved,
    refused: input.refused ?? null,
  };
  const basis = mealSuggestionBasis(inputs);

  // Stage 3: the call of the model.
  const generated = await within(
    flow.run(mealSuggestion, inputs, {
      ...(input.model === undefined ? {} : { model: input.model }),
      keep: replySummary,
    }),
    input.timeoutMs ?? MEAL_SUGGESTION_TIMEOUT_MS,
  );

  // Stage 4: the checks in code, on a reply that satisfies the schema.
  const checked: { answer: MealAnswer | null } = { answer: null };
  if (generated !== null && generated.ok) {
    const reply = generated.data;
    await flow.runCode(
      mealControl,
      {
        reply,
        meal,
        safety,
        basis,
        refused: input.refused ?? null,
        today,
      },
      () => {
        const log = createCheckLog();
        const verdict = checkedAnswer(reply, {
          safety,
          today,
          alerts,
          mealRules: rules,
          basis,
          shownParts: [...alerts.map((alert) => alert.food), ...traces],
          refused: input.refused ?? null,
          log,
        });
        checked.answer = verdict;
        return {
          output: controlOutputOf(verdict),
          checks: log.results(),
          kept: answerSummary(verdict),
        };
      },
    );
  }

  const answer: MealAnswer = checked.answer ?? { status: "unavailable" };
  // The journal is written after the answer: nothing here waits for it, and no
  // write counts against the 15 seconds of the model.
  const journaled = flow.finish(
    generated === null || !generated.ok
      ? generated !== null && generated.error === "refused"
        ? "refused"
        : "failed"
      : "done",
  );
  if (input.keepAlive) {
    input.keepAlive(journaled);
  }

  // Statuses and counts only: no meal text, no prompt, no reply.
  console.info(
    JSON.stringify({
      event: "meal.suggestion",
      attempt: input.refused === undefined ? 1 : 2,
      answer: answer.status,
      improvement:
        answer.status === "answered" ? answer.improvement.status : null,
      alerts: alerts.length,
      validatedProtocol: input.validated !== null,
      timedOut: generated === null,
      journaled: input.journal !== undefined,
    }),
  );

  return {
    alerts,
    traces,
    // An unknown item is never safe: the page names it for a patient with an
    // exclusion (REM-234). With no exclusion there is nothing to check it for.
    unchecked: hasSafetyConcern(safety) ? unchecked : [],
    checkIngredients: hasSafetyConcern(safety),
    answer,
  };
};

/**
 * The data of one generation. Each read checks the actor (D-26, D-27). A
 * failed read of the safety data is a failure: the caller shows no answer, and
 * never an answer built with no exclusion.
 *
 * The reads are the ones of the resolved protocol (`loadProtocolSources`): the
 * allergies, the intolerances, the coeliac flag and the diet are the patient's
 * own declaration and apply at once (D-30). The evictions in force are the
 * gate's. The content of the protocol comes from the validated version only.
 */
const loadMealInput = async (
  actor: Actor,
  patientId: Id,
  meal: string,
  at: Date,
  confirmed: readonly NormalizedItem[] | null = null,
): Promise<Result<MealSuggestionInput>> => {
  const sources: Result<ProtocolSources> = await loadProtocolSources(
    actor,
    patientId,
  );
  if (!sources.ok) {
    return sources;
  }

  // One read of the setting for this call. The seam reads no database. The
  // role is the one that the contract of the step names.
  const model = await stepModel(mealSuggestion);

  const codes = (confirmed ?? [])
    .map((item) => (item.food ? recordCode(item.food.id) : null))
    .filter((code): code is string => code !== null);
  const gateFoods =
    codes.length === 0
      ? new Map<string, GateFood>()
      : new Map(
          (await gateFoodsByCode(codes)).map((food) => [food.code, food]),
        );

  const { validated } = sources.data;
  return ok({
    meal,
    ...(confirmed === null ? {} : { confirmed, gateFoods }),
    safety: sources.data.safety,
    dietNote: sources.data.dietNote,
    validated,
    preferences: sources.data.preferences,
    safetyExtras: sources.data.safetyExtras,
    today: todayAtPractice(at),
    model,
    journal: { patientId, protocolVersionId: validated?.id ?? null },
  });
};

/** REMI's answer to the meal that a patient typed. */
export const suggestPlannedMeal = async (
  actor: Actor,
  patientId: Id,
  meal: string,
  at: Date = new Date(),
  options: MealSuggestionOptions = {},
): Promise<Result<MealSuggestion>> => {
  // Before any other read: a withdrawal stops the suggestions at once (REM-43).
  if (!(await careConsentInForce(actor, patientId))) {
    return err("not_permitted", "the care consent is not in force");
  }
  const input = await loadMealInput(actor, patientId, meal, at);
  return input.ok
    ? ok(await buildMealSuggestion({ ...input.data, ...options }))
    : input;
};

/**
 * The ticket of the one second suggestion of a meal (REM-103), for the page to
 * send back with « Une autre suggestion ». Null when the answer shows no
 * improvement: there is then nothing to refuse. Null too when the secret is
 * not set: the page then offers no second suggestion.
 *
 * The secret is `NEON_AUTH_COOKIE_SECRET`, the one secret of the patient app.
 * The signed text starts with a label of its own, so a ticket is never a valid
 * value for the cookie, and a cookie is never a valid ticket.
 */
export const issueMealRetryTicket = (
  entry: MealEntry,
  suggestion: MealSuggestion,
  at: Date = new Date(),
): string | null => {
  const secret = env().NEON_AUTH_COOKIE_SECRET;
  if (!secret || suggestion.answer.status !== "answered") {
    return null;
  }
  const { improvement } = suggestion.answer;
  if (improvement.status !== "shown") {
    return null;
  }
  return signMealRetry(
    {
      patientId: entry.patientId,
      mealId: entry.id,
      version: entry.updatedAt.getTime(),
      refused: {
        kind: improvement.kind,
        food: improvement.food,
        replaces: improvement.replaces,
      },
      exp: Math.floor(at.getTime() / 1000) + MEAL_RETRY_TTL_SECONDS,
    },
    secret,
  );
};

/**
 * The second suggestion of a meal, after « Pas pour moi » (REM-103, story 28).
 *
 * The order is the rule. The ticket is read first: a ticket that this server
 * did not sign, that is expired, or that another patient got, is refused. The
 * claim on the meal's row comes next, before the generation: a ticket that was
 * used one time is refused from then on, also when the generation fails. The
 * meal text comes from the row, never from the page.
 */
export const suggestAnotherMeal = async (
  actor: Actor,
  patientId: Id,
  ticket: unknown,
  at: Date = new Date(),
  options: MealSuggestionOptions = {},
): Promise<Result<MealSuggestion>> => {
  // Before the claim: a refused call must not use the ticket (REM-43).
  if (!(await careConsentInForce(actor, patientId))) {
    return err("not_permitted", "the care consent is not in force");
  }
  const secret = env().NEON_AUTH_COOKIE_SECRET;
  const claim = secret ? readMealRetry(ticket, secret, at.getTime()) : null;
  if (claim === null || claim.patientId !== patientId) {
    return err("not_permitted", "no valid ticket for a second suggestion");
  }
  const claimed = await claimMealRetry(
    actor,
    patientId,
    claim.mealId,
    claim.version,
  );
  if (!claimed.ok) {
    return claimed;
  }
  // The meal that the patient confirmed, when there is one (REM-234).
  const reading = await getMealReading(actor, patientId, claim.mealId);
  const input = await loadMealInput(
    actor,
    patientId,
    claimed.data.description,
    at,
    reading.ok ? reading.data.confirmed : null,
  );
  return input.ok
    ? ok(
        await buildMealSuggestion({
          ...input.data,
          ...options,
          refused: claim.refused,
        }),
      )
    : input;
};

/**
 * « C'est bien ça » (REM-234, `saisie/05-relire`): the patient confirms the
 * meal as REMI understood it, with the corrections, and gets the suggestion.
 * The meal and its reading come from the rows, never from the page. An answer
 * that the page did not offer is refused (`invalid_input`), and nothing is
 * stored. The meal's row is given back for the ticket of the second suggestion.
 */
export const confirmPatientMeal = async (
  actor: Actor,
  patientId: Id,
  mealId: Id,
  answer: unknown,
  at: Date = new Date(),
  options: MealSuggestionOptions = {},
): Promise<Result<{ entry: MealEntry; suggestion: MealSuggestion }>> => {
  // Before any other read: a withdrawal stops the suggestions at once (REM-43).
  if (!(await careConsentInForce(actor, patientId))) {
    return err("not_permitted", "the care consent is not in force");
  }
  const reading = await getMealReading(actor, patientId, mealId);
  if (!reading.ok) {
    return reading;
  }
  const reviewed = reviewAnswer(reading.data.items, answer);
  if (!reviewed.ok) {
    return reviewed;
  }
  const stored = await confirmMealReading(
    actor,
    patientId,
    mealId,
    reviewed.data.items,
    at,
  );
  if (!stored.ok) {
    return stored;
  }
  const entry = await getMealEntry(actor, mealId);
  if (!entry.ok) {
    return entry;
  }
  const input = await loadMealInput(
    actor,
    patientId,
    entry.data.description,
    at,
    reviewed.data.items,
  );
  if (!input.ok) {
    return input;
  }
  const suggestion = await buildMealSuggestion({
    ...input.data,
    ...options,
    review: {
      understood: reading.data.items,
      answer,
      checks: reviewed.data.checks,
    },
  });
  return ok({ entry: entry.data, suggestion });
};
