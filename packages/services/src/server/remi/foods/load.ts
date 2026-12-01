/**
 * The reads of the list of the foods that REMI can use — REM-196. The one
 * reader of the protocol (`loadProtocolSources`, then `resolveProtocol`)
 * gives the protocol and the safety data: this file reads no table of the
 * patient. It reads the confirmed foods « cuisinables », which belong to no
 * patient.
 *
 * Each read of the patient checks the actor (D-26, D-27): a practitioner reads
 * the files that it holds, and an admin a file that it opened. A failed read is
 * a failure, never a list built with no exclusion.
 */

import type { AllowedFoods } from "@remi/agent";

import type { Actor } from "../../../db/models/actor";
import { listConfirmedCookableFoods } from "../../../db/services/food-records";
import { isIsoDay } from "../../../shared/food-directives";
import { err, ok, type Result } from "../../../shared/result";
import type { Id } from "../../../types";
import { loadProtocolSources } from "../protocol/load";
import {
  gateSafetyOf,
  resolveProtocol,
  type ResolveProtocolInput,
} from "../protocol/resolve";
import { allowedFoods, allowedFoodsChecks } from "./allowed";

/**
 * The foods that the patient can eat on the day `date` (`YYYY-MM-DD` at the
 * practice), with their marks. A list that fails a check of the contract is
 * not given (On failure: `stop`).
 */
export const getAllowedFoods = async (
  actor: Actor,
  patientId: Id,
  date: string,
): Promise<Result<AllowedFoods>> => {
  if (!isIsoDay(date)) {
    return err("invalid_input", "The day is not a date YYYY-MM-DD.");
  }
  const sources = await loadProtocolSources(actor, patientId);
  if (!sources.ok) {
    return sources;
  }
  const resolveInput: ResolveProtocolInput = {
    date,
    validated: sources.data.validated,
    safety: sources.data.safety,
    dietNote: sources.data.dietNote,
    preferences: sources.data.preferences,
    safetyExtras: sources.data.safetyExtras,
  };
  const confirmed = await listConfirmedCookableFoods();
  const input = {
    protocol: resolveProtocol(resolveInput),
    safety: gateSafetyOf(resolveInput),
    foods: confirmed.map((entry) => ({
      gate: entry.gateFood,
      subGroupName: entry.food.subGroupNameFr,
    })),
    date,
  };
  const output = allowedFoods(input);
  const failed = allowedFoodsChecks(input, output).filter(
    (entry) => entry.result === "fail",
  );
  if (failed.length > 0) {
    return err(
      "upstream_failed",
      `The list failed the checks ${failed.map((entry) => entry.id).join(", ")}.`,
    );
  }
  return ok(output);
};
