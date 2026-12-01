"use server";

import {
  isSessionReadError,
  patientActor,
  setPatientCookingProfile,
} from "@remi/services/server";
import { currentPatient } from "@/lib/patient-auth/session";
import type { CookingActionResult } from "./state";

/**
 * Saves « Mes réglages en cuisine » (REM-199). A public endpoint: the values
 * are caller input, and the service checks each one against its list. The
 * patient's id comes from the session, never from the page (D-26).
 */
export const saveCookingProfileAction = async (
  input: unknown,
): Promise<CookingActionResult> => {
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
  const patientId = account.patientProfileId;
  const saved = await setPatientCookingProfile(
    patientActor(patientId),
    patientId,
    input,
  );
  return saved.ok ? { ok: true } : { ok: false, error: "unavailable" };
};
