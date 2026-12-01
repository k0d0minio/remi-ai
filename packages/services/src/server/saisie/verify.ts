/**
 * The steps `saisie/03-choisir` (its inputs) and `saisie/04-verifier` (the
 * checks of its reply) — REM-234, D-16. Pure: no I/O and no clock. The caller
 * gives the function that adds the unknown words to the list of the operator.
 *
 * The model sees each candidate by a short reference (`C1`), never by its id
 * in the base. The check maps the reference back to the list of its own item:
 * a reference outside that list, or a reply that names no candidate, leaves the
 * item unknown. The model never adds a food.
 */

import type {
  BaseFood,
  ChoiceReply,
  ChooseInputs,
  LinkedItem,
  UnderstoodItem,
  VerificationOutput,
} from "@remi/agent";

import { foodTokens, isFillerWord } from "../../ai/compatibility";
import type { RemiStageCheck } from "../../db/models/remi-run";
import type { UnknownTermEntry } from "../../db/services/unknown-food-terms";

/** The checks of the contract of `saisie/04-verifier`, in its order. */
export const VERIFY_CHECKS = [
  "choice-in-candidates",
  "each-item-decided",
  "unknowns-queued",
] as const;

/** The most alternatives that the page offers for one item. */
export const ALTERNATIVES_MAX = 3;

const candidateRef = (index: number) => `C${index + 1}`;

/** The inputs of `saisie/03-choisir`: the ambiguous items only, by reference. */
export const choiceInputs = (items: readonly LinkedItem[]): ChooseInputs => ({
  items: items
    .filter((item) => item.status === "ambiguous")
    .map((item) => ({
      ref: item.ref,
      written: item.written,
      candidates: item.candidates.map((candidate, index) => ({
        ref: candidateRef(index),
        label: candidate.name,
      })),
    })),
});

/** The key of an unknown word in the list: lower case, no accent, singular. */
export const unknownTermKey = (written: string) =>
  foodTokens(written)
    .filter((token) => !isFillerWord(token))
    .join(" ");

const others = (candidates: readonly BaseFood[], food: BaseFood | null) =>
  candidates
    .filter((candidate) => candidate.id !== food?.id)
    .slice(0, ALTERNATIVES_MAX);

export type VerifyResult = {
  output: VerificationOutput;
  checks: RemiStageCheck[];
};

/**
 * The step: each item with its food or unknown, and the result of each check.
 * `queue` adds the unknown words to the list of the operator. A failed write
 * fails the check `unknowns-queued`, and the reading goes on: the words stay
 * unknown for the patient either way.
 */
export const verifyChoices = async (
  linked: readonly LinkedItem[],
  reply: ChoiceReply | null,
  queue: (terms: readonly UnknownTermEntry[]) => Promise<void>,
): Promise<VerifyResult> => {
  const ambiguous = linked.filter((item) => item.status === "ambiguous");
  const choices = new Map<string, string | null>();
  for (const entry of reply?.choices ?? []) {
    if (!choices.has(entry.item)) {
      choices.set(entry.item, entry.candidate);
    }
  }

  let outside = 0;
  let undecided = 0;
  const items: UnderstoodItem[] = linked.map((item) => {
    const base = {
      ref: item.ref,
      written: item.written,
      quantity: item.quantity,
      dish: item.dish,
    };
    if (item.status === "linked") {
      const food = item.candidates.find((entry) => entry.id === item.link) ?? null;
      return { ...base, food, alternatives: [] };
    }
    if (item.status === "unknown") {
      return { ...base, food: null, alternatives: [] };
    }
    if (!choices.has(item.ref)) {
      undecided += 1;
      return { ...base, food: null, alternatives: others(item.candidates, null) };
    }
    const chosen = choices.get(item.ref) ?? null;
    if (chosen === null) {
      return { ...base, food: null, alternatives: others(item.candidates, null) };
    }
    const index = item.candidates.findIndex(
      (_, position) => candidateRef(position) === chosen.trim(),
    );
    const food = index >= 0 ? (item.candidates[index] ?? null) : null;
    if (food === null) {
      outside += 1;
    }
    return { ...base, food, alternatives: others(item.candidates, food) };
  });
  // A choice for an item that was not asked is outside the list too.
  outside += [...choices.keys()].filter(
    (ref) => !ambiguous.some((item) => item.ref === ref),
  ).length;

  const unknown = items
    .filter((item) => item.food === null)
    .map((item) => ({ term: unknownTermKey(item.written), example: item.written }))
    .filter((entry) => entry.term !== "");
  let queued = true;
  if (unknown.length > 0) {
    try {
      await queue(unknown);
    } catch {
      queued = false;
    }
  }

  return {
    output: { items },
    checks: [
      outside === 0
        ? { id: "choice-in-candidates", result: "pass", reason: null }
        : {
            id: "choice-in-candidates",
            result: "fail",
            reason: `outside:${outside}`,
          },
      undecided === 0
        ? {
            id: "each-item-decided",
            result: "pass",
            reason: ambiguous.length === 0 ? "not_applicable" : null,
          }
        : {
            id: "each-item-decided",
            result: "fail",
            reason: reply === null ? "no_reply" : `undecided:${undecided}`,
          },
      queued
        ? {
            id: "unknowns-queued",
            result: "pass",
            reason: unknown.length === 0 ? "not_applicable" : `queued:${unknown.length}`,
          }
        : { id: "unknowns-queued", result: "fail", reason: "queue_error" },
    ],
  };
};

/** What the journal keeps of the step: counts only, no word of the patient. */
export const verifySummary = (output: VerificationOutput) => ({
  items: output.items.length,
  known: output.items.filter((item) => item.food !== null).length,
  unknown: output.items.filter((item) => item.food === null).length,
});
