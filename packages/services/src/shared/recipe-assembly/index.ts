/**
 * The assembler of a recipe from a skeleton (REM-194). Isomorphic and pure.
 */
export { assembleRecipe, SPICE_NOTE } from "./assemble";
export type {
  AssembledRecipe,
  AssemblyFood,
  AssemblyInput,
  AssemblyRefusal,
} from "./assemble";
export { gramGrid, gramStep, portionGrams } from "./quantities";
export type { MealPortionTargets } from "./quantities";
export { frenchList, stepText } from "./text";
export type { Mention, StepText, StepTextInput } from "./text";
