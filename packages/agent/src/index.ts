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

export {
  optionMarks,
  recipeChoice,
  recipeChoiceSchemaFor,
} from "../flows/generation/02-choisir/step";
export type {
  RecipeChoiceInputs,
  RecipeChoiceOption,
  RecipeChoiceProfile,
  RecipeChoiceReply,
  RecipeChoiceSlot,
} from "../flows/generation/02-choisir/step";

export {
  choiceCheckIds,
  choiceCheckSchema,
  choiceCheckStep,
  choiceRefusalCodes,
} from "../flows/generation/03-controle-choix/step";
export type {
  ChoiceCheck,
  ChoiceCheckId,
} from "../flows/generation/03-controle-choix/step";

export {
  recipeWriting,
  recipeWritingSchemaFor,
  writingStepKey,
} from "../flows/generation/04-rediger/step";
export type {
  RecipeWritingInputs,
  RecipeWritingReply,
} from "../flows/generation/04-rediger/step";

export {
  recipeCheckIds,
  recipeCheckSchema,
  recipeCheckStep,
  recipeRefusalCodes,
} from "../flows/generation/05-controle/step";
export type {
  RecipeCheck,
  RecipeCheckId,
  RecipeRefusal,
  RecipeRefusalCode,
} from "../flows/generation/05-controle/step";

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

export { extraction } from "../flows/saisie/01-extraire/step";
export type {
  ExtractInputs,
  ExtractionReply,
} from "../flows/saisie/01-extraire/step";

export {
  baseFoodSchema,
  linkStatuses,
  linking,
  linkingSchema,
} from "../flows/saisie/02-relier/step";
export type {
  BaseFood,
  LinkedItem,
  LinkingOutput,
} from "../flows/saisie/02-relier/step";

export { choice } from "../flows/saisie/03-choisir/step";
export type {
  ChoiceItem,
  ChoiceReply,
  ChooseInputs,
} from "../flows/saisie/03-choisir/step";

export {
  understoodItemSchema,
  verification,
} from "../flows/saisie/04-verifier/step";
export type {
  UnderstoodItem,
  VerificationOutput,
} from "../flows/saisie/04-verifier/step";

export {
  itemAnswerSchema,
  normalizedMealSchema,
  review,
} from "../flows/saisie/05-relire/step";
export type {
  ItemAnswer,
  NormalizedItem,
  NormalizedMeal,
} from "../flows/saisie/05-relire/step";
