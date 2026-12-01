/**
 * The recap of an activation and its blockers — story 19.
 *
 * Before « Activer l'accompagnement » the practitioner reads a recap: the
 * validated values, each eviction with its period, and the elements that
 * REMI did not recognise. `activationRecap` builds it and names what blocks
 * the activation. The console shows it, and the service runs it again on the
 * server before it activates.
 *
 * The six blockers of this version:
 * - the file has no validated version,
 * - a mandatory safety answer is missing (allergies or intolerances),
 * - the patient names a coeliac disease and the practitioner has answered
 *   neither « Oui » nor « Non » (REM-165),
 * - a validated calculation is marked « estimation à revalider » (REM-79),
 * - an eviction has no period and no durable status,
 * - the validated protocol has a contradiction that blocks the activation
 *   (REM-212): a food to favour that is also a total eviction (Jamie,
 *   2026-11-30, Q5). REMI changes no value: the practitioner changes it.
 *
 * The other contradictions of the protocol are in the recap and block nothing
 * here: the missing calorie target stops the generation of recipes only.
 *
 * An element that is not recognised never blocks. The recap lists it, and it
 * stays not applied (D-30: unknown composition is never shown as safe).
 *
 * Isomorphic: no I/O and no clock.
 */

import type { Contradiction, ContradictionId } from "@remi/agent";

import { calculationKinds, type CalculationKind } from "./calculations";
import type { ProtocolSnapshot } from "./protocol-snapshot";
import type { SafetyList } from "./safety-highlights";

/** The validated version that the activation will apply. */
export type ActivationVersion = {
  versionNumber: number;
  validatedAt: Date;
  snapshot: ProtocolSnapshot;
};

/**
 * One « Éviction totale » as the recap reads it. The dates are ISO dates
 * (`2026-12-01`). `durable` is the durable status: the eviction has no end.
 */
export type ActivationEviction = {
  /** What is evicted, as the practitioner wrote it. */
  label: string;
  periodStart: string | null;
  periodEnd: string | null;
  durable: boolean;
};

export type ActivationInput = {
  /** Null when the practitioner has validated nothing yet. */
  validated: ActivationVersion | null;
  /** The state of each mandatory safety answer, from `safetyList`. */
  safety: {
    allergies: SafetyList["state"];
    intolerances: SafetyList["state"];
  };
  /**
   * The patient's pathologies name a coeliac disease and the practitioner has
   * not answered (`celiacToConfirm`).
   */
  celiacToConfirm: boolean;
  /**
   * The calculations with a validated value that a later change of the
   * patient marked « estimation à revalider » (`needsRevalidation`).
   */
  staleCalculations: readonly CalculationKind[];
  evictions: readonly ActivationEviction[];
  /** The elements of the directives that REMI did not recognise. */
  unrecognised: readonly string[];
  /**
   * The contradictions of the validated protocol (REM-212,
   * `server/remi/protocol/contradictions.ts`). Empty when no version is
   * validated.
   */
  contradictions: readonly Contradiction[];
};

export type ActivationBlocker =
  | { kind: "no_validated_version" }
  | { kind: "safety_answer_missing"; field: "allergies" | "intolerances" }
  | { kind: "celiac_to_confirm" }
  | { kind: "calculation_to_revalidate"; calculation: CalculationKind }
  | { kind: "eviction_without_period"; label: string }
  | { kind: "contradiction"; id: ContradictionId; subjects: string[] };

/** The validated values, one entry for each topic of the protocol. */
export type ActivationValues = {
  versionNumber: number;
  validatedAt: Date;
  /** The titles, in the practitioner's order of priority. */
  goals: string[];
  recommendations: number;
  /** The names, in the practitioner's order. */
  supplements: string[];
  /** An instruction is in force. */
  instruction: boolean;
  calculations: { kind: CalculationKind; value: number }[];
};

export type ActivationRecap = {
  /** Null when the file has no validated version. */
  values: ActivationValues | null;
  /** Each eviction. `resolved` is false when it blocks. */
  evictions: (ActivationEviction & { resolved: boolean })[];
  /** Listed, never applied, never a blocker. */
  unrecognised: string[];
  /**
   * Each contradiction of the validated protocol, blocking or flagged. The
   * ones that block the activation are in `blockers` too.
   */
  contradictions: Contradiction[];
  blockers: ActivationBlocker[];
};

const hasText = (value: string | null) =>
  value !== null && value.trim() !== "";

/** An eviction is resolved by a period or by the durable status. */
export const isResolvedEviction = (eviction: ActivationEviction) =>
  eviction.durable ||
  hasText(eviction.periodStart) ||
  hasText(eviction.periodEnd);

const valuesOf = (validated: ActivationVersion): ActivationValues => ({
  versionNumber: validated.versionNumber,
  validatedAt: validated.validatedAt,
  goals: validated.snapshot.goals.map((goal) => goal.title),
  recommendations: validated.snapshot.recommendations.length,
  supplements: validated.snapshot.supplements.map(
    (supplement) => supplement.name,
  ),
  instruction: validated.snapshot.instruction !== null,
  calculations: validated.snapshot.calculations.map((calculation) => ({
    kind: calculation.kind,
    value: calculation.value,
  })),
});

/**
 * The recap and the blockers, from the facts alone. The blockers come in a
 * fixed order: the version, the safety answers, the coeliac disease to
 * confirm, the calculations to
 * revalidate in the order of `calculationKinds`, then the evictions in the
 * order of the input, then the contradictions that block the activation.
 */
export const activationRecap = (input: ActivationInput): ActivationRecap => {
  const evictions = input.evictions.map((eviction) => ({
    ...eviction,
    resolved: isResolvedEviction(eviction),
  }));
  const unrecognised = [
    ...new Set(
      input.unrecognised
        .map((element) => element.trim())
        .filter((element) => element !== ""),
    ),
  ];
  const blockers: ActivationBlocker[] = [];
  if (input.validated === null) {
    blockers.push({ kind: "no_validated_version" });
  }
  if (input.safety.allergies === "not_entered") {
    blockers.push({ kind: "safety_answer_missing", field: "allergies" });
  }
  if (input.safety.intolerances === "not_entered") {
    blockers.push({ kind: "safety_answer_missing", field: "intolerances" });
  }
  if (input.celiacToConfirm) {
    blockers.push({ kind: "celiac_to_confirm" });
  }
  for (const calculation of calculationKinds) {
    if (input.staleCalculations.includes(calculation)) {
      blockers.push({ kind: "calculation_to_revalidate", calculation });
    }
  }
  for (const eviction of evictions) {
    if (!eviction.resolved) {
      blockers.push({ kind: "eviction_without_period", label: eviction.label });
    }
  }
  for (const contradiction of input.contradictions) {
    if (
      contradiction.severity === "blocking" &&
      contradiction.blocks.includes("activation")
    ) {
      blockers.push({
        kind: "contradiction",
        id: contradiction.id,
        subjects: contradiction.subjects.map((subject) => subject.label),
      });
    }
  }
  return {
    values: input.validated === null ? null : valuesOf(input.validated),
    evictions,
    unrecognised,
    contradictions: [...input.contradictions],
    blockers,
  };
};

/** True when nothing blocks the activation. */
export const canActivate = (recap: ActivationRecap) =>
  recap.blockers.length === 0;

/** Stored in English. The console's journal has the French of it. */
export const careActivationReason = "the practitioner activated the care";
