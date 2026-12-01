/**
 * @remi/agent — REMI's prompts, as a folder tree (REM-188).
 *
 * `REMI.md` is the identity. Each folder of `flows/<flow>/` is one step: its
 * contract (`CONTEXT.md`), its prompt (`prompt.md`, a model step only) and its
 * shape (`step.ts`). A new step is one new folder and one line below.
 * `tree.test.ts` fails when a folder has no line here, or a line has no folder.
 *
 * Isomorphic and pure: no I/O, no clock, no import of another package of the
 * repo. The call of the model, the code of the steps of kind `code` and the
 * journal are in `@remi/services`.
 */

export { flowOrder } from "./flow";
export { prepareCall, refuseUnnamedInputs } from "./step";
export type { CodeStep, Step } from "./step";

export {
  RESOLVED_PROTOCOL_SCHEMA_VERSION,
  redactResolvedProtocol,
  resolveProtocolStep,
  resolvedProtocolSchema,
} from "../flows/protocole/01-resoudre/step";
export type { ResolvedProtocol } from "../flows/protocole/01-resoudre/step";

export {
  contradictionIds,
  contradictionsStep,
  redactContradictions,
} from "../flows/protocole/02-contradictions/step";
export type {
  Contradiction,
  ContradictionBlock,
  ContradictionId,
} from "../flows/protocole/02-contradictions/step";

export {
  allowedFoodsSchema,
  allowedFoodsStep,
  summariseAllowedFoods,
} from "../flows/generation/01-aliments-permis/step";
export type { AllowedFoods } from "../flows/generation/01-aliments-permis/step";

export { mealControl } from "../flows/meal/02-control/step";
export type { MealControlOutput } from "../flows/meal/02-control/step";

export {
  mealSuggestion,
  mealSuggestionBasis,
} from "../flows/meal/01-suggest/step";
export type {
  MealPromptContext,
  MealSuggestionReply,
} from "../flows/meal/01-suggest/step";
