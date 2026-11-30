/**
 * The contradictions of the protocol — REM-212, section 6 of the design
 * (`.icm/docs/design/moteur-nutritionnel.md`). The contract is
 * `protocole/02-contradictions` of `@remi/agent`, and this file is its code.
 *
 * It reads a resolved protocol, built from the working copy before the
 * validation or from the validated version before a flow. It lists the eight
 * contradictions, each one blocking or flagged. REMI changes no value: it names
 * the contradiction and the terms, and a person decides.
 *
 * What blocks what:
 * - A food to favour that is also a total eviction blocks the activation
 *   (Jamie, 2026-11-30, Q5).
 * - A calorie target that is absent blocks the generation of recipes. It does
 *   not block the suggestion of a meal, which works with level 1 and the frame
 *   (Q6), and it does not block the activation.
 * - A risk profile with no review chosen blocks the generation.
 * - The five others are flagged.
 *
 * Pure: no I/O and no clock.
 */

import {
  contradictionIds,
  type Contradiction,
  type ContradictionBlock,
  type ContradictionId,
  type ResolvedProtocol,
} from "@remi/agent";

import type { RemiStageCheck } from "../../../db/models/remi-run";

/**
 * The tolerance of the comparison of the protein in grams with the protein
 * percentage of the breakdown: 10 % of the grams. It is an engineering value,
 * not a nutritional rule of Morgane: the two numbers come from two screens,
 * and a small gap is a rounding. Morgane can change it (finding F2).
 */
export const PROTEIN_SPLIT_TOLERANCE = 0.1;

/**
 * The sum of the three percentages of the breakdown can be this far from 100
 * before it is flagged. The percentages need not total 100 (REMI normalises
 * nothing): only a sum that is far away is a mistake of entry.
 */
export const SPLIT_SUM_TOLERANCE = 10;

/** Energy of one gram of protein, in kcal. */
const KCAL_PER_PROTEIN_GRAM = 4;

type Subject = Contradiction["subjects"][number];

const subject = (label: string, freeText = false): Subject => ({
  label,
  freeText,
});

const slotLabels = {
  breakfast: "petit-déjeuner",
  lunch: "déjeuner",
  snack: "collation",
  dinner: "dîner",
} as const;

/** Diet and orientation pairs that cannot go together. */
const INCOMPATIBLE_ORIENTATIONS: Readonly<Record<string, readonly string[]>> = {
  ketogenic: ["carb_leaning"],
};

type Detector = (protocol: ResolvedProtocol) => {
  severity: Contradiction["severity"];
  blocks: ContradictionBlock[];
  subjects: Subject[];
} | null;

const detectors: Record<ContradictionId, Detector> = {
  "protein-vs-split": ({ parameters }) => {
    const { energyKcal, proteinGrams, breakdown } = parameters;
    const percent = breakdown?.proteinPct ?? null;
    if (energyKcal === null || proteinGrams === null || percent === null) {
      return null;
    }
    const fromSplit = (energyKcal * percent) / 100 / KCAL_PER_PROTEIN_GRAM;
    return Math.abs(fromSplit - proteinGrams) >
      proteinGrams * PROTEIN_SPLIT_TOLERANCE
      ? {
          severity: "flagged",
          blocks: [],
          subjects: [
            subject(`${Math.round(proteinGrams)} g de protéines par jour`),
            subject(`${percent} % de protéines`),
          ],
        }
      : null;
  },

  "split-incoherent": ({ parameters }) => {
    const split = parameters.breakdown;
    if (split === null) {
      return null;
    }
    const values: [string, number | null][] = [
      ["glucides", split.carbohydratePct],
      ["lipides", split.fatPct],
      ["protéines", split.proteinPct],
    ];
    const outOfBounds = values.filter(
      (entry): entry is [string, number] =>
        entry[1] !== null && (entry[1] < 0 || entry[1] > 100),
    );
    const present = values.filter(
      (entry): entry is [string, number] => entry[1] !== null,
    );
    const sum = present.reduce((total, entry) => total + entry[1], 0);
    // A sum is read only when the three values are there.
    const farFrom100 =
      present.length === 3 && Math.abs(sum - 100) > SPLIT_SUM_TOLERANCE;
    if (outOfBounds.length === 0 && !farFrom100) {
      return null;
    }
    return {
      severity: "flagged",
      blocks: [],
      subjects:
        outOfBounds.length > 0
          ? outOfBounds.map(([name, value]) => subject(`${name} ${value} %`))
          : [subject(`somme de ${sum} %`)],
    };
  },

  "orientation-vs-diet": ({ frame, parameters }) => {
    const refused = INCOMPATIBLE_ORIENTATIONS[frame.diet.key ?? ""] ?? [];
    const meals = parameters.mealOrientations.filter((entry) =>
      refused.includes(entry.orientation),
    );
    return meals.length === 0
      ? null
      : {
          severity: "flagged",
          blocks: [],
          subjects: meals.map((entry) => subject(slotLabels[entry.slot])),
        };
  },

  "favour-and-eviction": ({ overridden }) => {
    const terms = overridden.filter(
      (entry) => entry.kind === "favour" && entry.by === "eviction",
    );
    return terms.length === 0
      ? null
      : {
          severity: "blocking",
          blocks: ["activation"],
          subjects: terms.map((entry) => subject(entry.term)),
        };
  },

  "preference-vs-allergy": ({ preferences }) =>
    preferences.ignored.length === 0
      ? null
      : {
          severity: "flagged",
          blocks: [],
          subjects: preferences.ignored.map((entry) => subject(entry.text, true)),
        },

  "targets-infeasible": ({ frame, parameters }) => {
    const { energyKcal, proteinGrams } = parameters;
    const subjects: Subject[] = [];
    if (
      energyKcal !== null &&
      proteinGrams !== null &&
      proteinGrams * KCAL_PER_PROTEIN_GRAM > energyKcal
    ) {
      subjects.push(
        subject(`${Math.round(proteinGrams)} g de protéines`),
        subject(`${Math.round(energyKcal)} kcal`),
      );
    }
    // The meals are entered and none is on: no meal can carry a target.
    const noMealOn =
      frame.meals.length > 0 &&
      frame.meals.every((meal) => meal.state !== "on") &&
      frame.meals.every((meal) => meal.state !== "not_entered") &&
      (energyKcal !== null || proteinGrams !== null);
    if (noMealOn) {
      subjects.push(subject("aucun repas actif"));
    }
    return subjects.length === 0
      ? null
      : { severity: "flagged", blocks: [], subjects };
  },

  "calorie-target-missing": ({ parameters }) =>
    parameters.energyKcal === null
      ? {
          severity: "blocking",
          blocks: ["generation"],
          subjects: [subject("objectif calorique")],
        }
      : null,

  "risk-profile-without-review": ({ safety }) =>
    safety.riskProfile.flags.length > 0 &&
    safety.riskProfile.reviewChoice === null
      ? {
          severity: "blocking",
          blocks: ["generation"],
          subjects: safety.riskProfile.flags.map((flag) => subject(flag)),
        }
      : null,
};

/** The contradictions of a resolved protocol, in the order of the design. */
export const findContradictions = (
  protocol: ResolvedProtocol,
): Contradiction[] =>
  contradictionIds.flatMap((id) => {
    const found = detectors[id](protocol);
    return found === null ? [] : [{ id, ...found }];
  });

/** The checks of the contract of `protocole/02-contradictions`: one for each. */
export const CONTRADICTION_CHECKS = contradictionIds;

/**
 * The result of each check: `fail` when the contradiction is found, with the
 * number of its subjects as the reason code. The journal keeps this list.
 */
export const contradictionChecks = (
  found: readonly Contradiction[],
): RemiStageCheck[] =>
  contradictionIds.map((id) => {
    const entry = found.find((candidate) => candidate.id === id);
    return entry
      ? {
          id,
          result: "fail" as const,
          reason: `${entry.severity}:${entry.subjects.length}`,
        }
      : { id, result: "pass" as const, reason: null };
  });

/** The contradictions that stop what `block` names. */
export const blockingContradictions = (
  found: readonly Contradiction[],
  block: ContradictionBlock,
): Contradiction[] =>
  found.filter(
    (entry) => entry.severity === "blocking" && entry.blocks.includes(block),
  );
