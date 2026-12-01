/**
 * The step `saisie/05-relire`: the answer of the patient to « J'ai compris :
 * … » — REM-234, design §5.2. Pure: no I/O and no clock.
 *
 * The server stored the meal as REMI understood it. The answer of the patient
 * can only keep a food, take one of the alternatives that the page showed, or
 * remove an item. Any other food is refused: the patient cannot link a word to
 * a food that REMI did not offer (Jamie, 2026-12-01, Q1). An unknown item stays
 * unknown until the patient removes it.
 */

import {
  itemAnswerSchema,
  type ItemAnswer,
  type NormalizedItem,
  type UnderstoodItem,
} from "@remi/agent";
import { z } from "zod";

import type { RemiStageCheck } from "../../db/models/remi-run";
import { err, ok, type Result } from "../../shared/result";

/** The checks of the contract of `saisie/05-relire`, in its order. */
export const REVIEW_CHECKS = ["choices-offered", "patient-confirmed"] as const;

/** A meal has few items. A longer answer is not from the page. */
const ANSWER_MAX = 40;

const answerSchema = z.array(itemAnswerSchema).max(ANSWER_MAX);

export type Reviewed = {
  items: NormalizedItem[];
  checks: RemiStageCheck[];
};

/**
 * The confirmed meal, or an error when the answer is not one that the page
 * offered. An item with no answer is kept as REMI understood it. A meal with
 * no item left is refused: there is nothing to suggest on.
 */
export const reviewAnswer = (
  understood: readonly UnderstoodItem[],
  answer: unknown,
): Result<Reviewed> => {
  const parsed = answerSchema.safeParse(answer);
  if (!parsed.success) {
    return err("invalid_input", "the answer is not one that the page offers");
  }
  const byRef = new Map<string, ItemAnswer>();
  for (const entry of parsed.data) {
    if (byRef.has(entry.ref)) {
      return err("invalid_input", "an item has two answers");
    }
    byRef.set(entry.ref, entry);
  }
  if ([...byRef.keys()].some((ref) => !understood.some((item) => item.ref === ref))) {
    return err("invalid_input", "the answer names an item that REMI did not show");
  }

  const items: NormalizedItem[] = [];
  for (const item of understood) {
    const entry = byRef.get(item.ref) ?? { ref: item.ref, action: "keep", food: null };
    if (entry.action === "remove") {
      continue;
    }
    let food = item.food;
    if (entry.action === "food") {
      const offered = [item.food, ...item.alternatives].find(
        (candidate) => candidate !== null && candidate.id === entry.food,
      );
      if (!offered) {
        return err("invalid_input", "the food is not one that the page offered");
      }
      food = offered;
    }
    items.push({
      written: item.written,
      quantity: item.quantity,
      dish: item.dish,
      food,
    });
  }
  if (items.length === 0) {
    return err("invalid_input", "the confirmed meal has no item");
  }

  return ok({
    items,
    checks: [
      { id: "choices-offered", result: "pass", reason: null },
      {
        id: "patient-confirmed",
        result: "pass",
        reason: `changed:${parsed.data.filter((entry) => entry.action !== "keep").length}`,
      },
    ],
  });
};

/** What the journal keeps of the step: counts only, no word of the patient. */
export const reviewSummary = (items: readonly NormalizedItem[]) => ({
  items: items.length,
  unknown: items.filter((item) => item.food === null).length,
});
