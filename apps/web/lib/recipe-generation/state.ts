/**
 * The answer of « Propose-moi une recette » (REM-198). Kept out of
 * `actions.ts`: a "use server" file exports only actions.
 *
 * - `signed_out`: no session. The patient signs in again.
 * - `unavailable`: no recipe was made: the provider failed, the recipe was
 *   refused twice, or nothing could be made. The patient reads the message of
 *   excuse, and the server log keeps the reason.
 */
export type RecipeGenerationError = "signed_out" | "unavailable";

export type RecipeGenerationResult =
  | { ok: true; id: string }
  | { ok: false; error: RecipeGenerationError };
