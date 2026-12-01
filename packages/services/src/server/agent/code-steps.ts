/**
 * The code of the steps of kind `code` — REM-212. The contract of such a step
 * is in `@remi/agent` and its function is in this package. This table names,
 * for each code step, the checks that its function reports. `code-steps.test.ts`
 * compares it with the contracts: a contract with no function, a function with
 * no contract, and a check that is in one and not in the other each fail a test.
 *
 * The runner also refuses, at run time, a code step that reports other checks
 * than its contract names.
 */

import { MEAL_CONTROL_CHECKS } from "../meals/suggest";
import { ALLOWED_FOODS_CHECKS } from "../remi/foods/allowed";
import { PROTOCOL_STAGE_CHECKS } from "../remi/protocol/stages";
import { RECIPE_CHECKS } from "../remi/recipes/check";
import { CHOICE_CHECKS } from "../remi/recipes/choice";
import { LINK_CHECKS } from "../saisie/link";
import { VERIFY_CHECKS } from "../saisie/verify";

export const codeStepChecks: Readonly<Record<string, readonly string[]>> = {
  ...PROTOCOL_STAGE_CHECKS,
  "meal/02-control": MEAL_CONTROL_CHECKS,
  "generation/01-aliments-permis": ALLOWED_FOODS_CHECKS,
  "generation/03-controle-choix": CHOICE_CHECKS,
  "generation/05-controle": RECIPE_CHECKS,
  "saisie/02-relier": LINK_CHECKS,
  "saisie/04-verifier": VERIFY_CHECKS,
};
