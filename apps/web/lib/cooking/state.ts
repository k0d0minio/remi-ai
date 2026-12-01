/**
 * The answer of the save of « Mes réglages en cuisine » (REM-199). Kept out of
 * `actions.ts`: a "use server" file exports only actions.
 *
 * - `signed_out`: no session. The patient signs in again.
 * - `unavailable`: the write failed, or the service refused the values.
 */
export type CookingActionError = "signed_out" | "unavailable";

export type CookingActionResult =
  { ok: true } | { ok: false; error: CookingActionError };
