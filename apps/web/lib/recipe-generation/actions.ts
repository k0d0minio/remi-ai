"use server";

import { after } from "next/server";
import {
  generatePatientRecipe,
  isSessionReadError,
  patientActor,
} from "@remi/services/server";
import { aiReady } from "@/lib/ai";
import { careConsentHeld, currentPatient } from "@/lib/patient-auth/session";
import type { RecipeGenerationResult } from "./state";

/**
 * Makes one recipe for the next meal of the patient (REM-198). The patient's
 * id comes from the session, never from the page (D-26). No generation without
 * the care consent (REM-43): the next page of the space sends the patient to
 * the consent screen. The journal of REMI is written after the answer
 * (`after`), so the patient does not wait for it.
 */
export const generateRecipeAction =
  async (): Promise<RecipeGenerationResult> => {
    let account;
    try {
      account = await currentPatient();
    } catch (cause) {
      if (isSessionReadError(cause)) {
        return { ok: false, error: "unavailable" };
      }
      throw cause;
    }
    if (!account) {
      return { ok: false, error: "signed_out" };
    }
    if (!(await careConsentHeld(account))) {
      return { ok: false, error: "unavailable" };
    }
    const patientId = account.patientProfileId;
    aiReady();
    const generated = await generatePatientRecipe(
      patientActor(patientId),
      patientId,
      { keepAlive: (journal) => after(journal) },
    );
    return generated.ok
      ? { ok: true, id: generated.data.id }
      : { ok: false, error: "unavailable" };
  };
