/**
 * The check of the generated recipes of a day — REM-195. The contract is
 * `generation/05-controle` of `@remi/agent`.
 */

export {
  checkGeneratedRecipes,
  DEFAULT_COOKING_LEVEL,
  DEFAULT_EQUIPMENT,
  DIET_WORD_PATTERNS,
  ENERGY_TOLERANCE,
  RECIPE_CHECKS,
  recipeCheckChecks,
} from "./check";
export type { GeneratedRecipe, RecipeCheckInput } from "./check";

/** The generation of one recipe — REM-198. */
export { generatePatientRecipe, MAX_ATTEMPTS } from "./generate";
export type { GenerateRecipeOptions, GenerationStop } from "./generate";
