"use server";

import { practiceHref } from "@remi/practice/routes";
import { revalidatePath } from "next/cache";
import { patientOf, setPatientRiskFlag } from "@remi/services/server";
import { userMessage, type EnteredRiskFlag } from "@remi/services/shared";
import {
  ensureDatabase,
  requireActor,
  requireOperator,
} from "@remi/practice/host";

export type RiskFlagSaveState =
  | { error: null; active: boolean }
  | { error: string; active: null };

const NO_SUCH_FILE = "Ce dossier patient est introuvable.";
const NOT_SAVED =
  "L'enregistrement a échoué. Rien n'a été enregistré : réessayez.";

/**
 * Ticks or clears one box of « Profil à risque » (REM-239). The service checks
 * the box and the actor (D-27): only an operator who holds the file writes.
 * It writes the audit event with the box, never its value. A refused change
 * writes nothing.
 */
export const setRiskFlagAction = async (
  patientId: string,
  flag: EnteredRiskFlag,
  active: boolean,
): Promise<RiskFlagSaveState> => {
  const operator = await requireOperator();
  const actor = await requireActor();
  ensureDatabase();
  if (!(await patientOf(actor, patientId, "write")).ok) {
    return { error: NO_SUCH_FILE, active: null };
  }
  let result;
  try {
    result = await setPatientRiskFlag(
      actor,
      patientId,
      { id: operator.id, email: operator.email, name: operator.name },
      flag,
      active,
    );
  } catch (cause) {
    console.error("[risk-profile] the save failed", cause);
    return { error: NOT_SAVED, active: null };
  }
  if (!result.ok) {
    console.error("[risk-profile] the save was refused", {
      patient: patientId,
      error: result.error,
      message: result.message,
    });
    return {
      error: result.error === "not_found" ? NO_SUCH_FILE : userMessage(result),
      active: null,
    };
  }
  revalidatePath(practiceHref(`/patients/${patientId}`));
  return {
    error: null,
    active: flag === "renal" ? result.data.renal : result.data.eatingDisorder,
  };
};
