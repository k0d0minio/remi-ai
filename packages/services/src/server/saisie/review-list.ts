/**
 * The list of the words that REMI could not link to a food — REM-234 (Jamie,
 * 2026-12-01, Q1). The console shows it to the REMI team: the same role as the
 * diagnostic view. The operator adds a word to the lexicon by a ticket.
 *
 * A row names no patient and no meal: the word, an example as written, a count
 * and two dates.
 */

import type { OperatorRole } from "../../db/models/operator";
import type { UnknownFoodTerm } from "../../db/models/meal-reading";
import { listUnknownFoodTermRows } from "../../db/services/unknown-food-terms";
import { canManageOperators } from "../../shared/operator";
import { err, ok, type Result } from "../../shared/result";

/** The console account that asks. The service reads its role, never a flag. */
export type ReviewListOperator = { role: OperatorRole };

export const listUnknownFoodTerms = async (
  operator: ReviewListOperator,
): Promise<Result<UnknownFoodTerm[]>> =>
  canManageOperators(operator.role)
    ? ok(await listUnknownFoodTermRows())
    : err("not_permitted", "only the REMI team reads the unknown words");
