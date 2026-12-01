/**
 * The check of the choice of the model — REM-198, D-16. The contract is
 * `generation/03-controle-choix` of `@remi/agent`.
 *
 * The schema of the call already holds each slot to the codes of its options.
 * This function checks it again in code: no choice reaches the assembler on
 * the word of the model or of the seam alone. A reason is a code, never a text.
 *
 * Pure: no I/O and no clock.
 */

import {
  choiceCheckIds,
  type ChoiceCheck,
  type RecipeChoiceReply,
  type RecipeChoiceSlot,
} from "@remi/agent";

import type { RemiStageCheck } from "../../../db/models/remi-run";

export const CHOICE_CHECKS = choiceCheckIds;

export type ChoiceCheckInput = {
  reply: RecipeChoiceReply;
  slots: readonly RecipeChoiceSlot[];
  /** The keys of the flavour profiles that the skeleton accepts. */
  profiles: readonly string[];
};

type Reason = ChoiceCheck["reasons"][number];

export const checkChoice = (input: ChoiceCheckInput): ChoiceCheck => {
  const reasons: Reason[] = [];
  const known = new Map(input.slots.map((slot) => [slot.key, slot]));

  for (const [key, code] of Object.entries(input.reply.foods)) {
    const slot = known.get(key);
    if (slot === undefined) {
      reasons.push({ check: "slots-known", code: "unknown-slot", slot: null });
      continue;
    }
    if (
      code !== null &&
      !slot.options.some((option) => option.code === code)
    ) {
      reasons.push({
        check: "codes-allowed",
        code: "code-not-an-option",
        slot: key,
      });
    }
  }
  for (const slot of input.slots) {
    const code = input.reply.foods[slot.key];
    if (slot.required && (code === null || code === undefined)) {
      reasons.push({
        check: "required-slots-filled",
        code: "required-slot-empty",
        slot: slot.key,
      });
    }
  }
  if (!input.profiles.includes(input.reply.profile)) {
    reasons.push({
      check: "profile-permitted",
      code: "profile-not-permitted",
      slot: null,
    });
  }
  return { status: reasons.length === 0 ? "accepted" : "refused", reasons };
};

/** The result of each check of the contract, for the journal: codes only. */
export const choiceCheckChecks = (output: ChoiceCheck): RemiStageCheck[] =>
  CHOICE_CHECKS.map((id) => {
    const failed = output.reasons.filter((reason) => reason.check === id);
    return {
      id,
      result: failed.length === 0 ? "pass" : "fail",
      reason:
        failed.length === 0
          ? null
          : [...new Set(failed.map((reason) => reason.code))].join(","),
    };
  });
