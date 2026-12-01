/**
 * The reads of the resolved protocol — REM-212. This is the one place that
 * loads what `resolveProtocol` needs: the declaration of the patient, live, and
 * the latest validated version. A flow calls `loadProtocolSources` and gives
 * the result to `resolveProtocol` (a pure function), so no reader of the
 * protocol reads a table of its own.
 *
 * Each read checks the actor (D-26, D-27). A failed read is a failure: the
 * caller shows nothing, and never a value built with no exclusion. A stored
 * version that cannot be read is `upstream_failed`, and no flow falls back to
 * the working copy.
 */

import type { Actor } from "../../../db/models/actor";
import { getValidatedProtocol } from "../../../db/services/protocol-versions";
import { ok, type Result } from "../../../shared/result";
import type { Id } from "../../../types";
import {
  loadPatientSafety,
  type LoadedPatientSafety,
} from "../../patient-safety";
import { getPatientRiskProfile } from "../../../db/services/patient-risk-profile";
import {
  noPreferences,
  noSafetyExtras,
  type PatientPreferences,
  type SafetyExtras,
  type ValidatedVersion,
} from "./resolve";

export type ProtocolSources = LoadedPatientSafety & {
  /** The latest validated version, with the id of its row. Null when none. */
  validated: (ValidatedVersion & { id: Id }) | null;
  preferences: PatientPreferences;
  safetyExtras: SafetyExtras;
};

/**
 * The reads for one patient. The risk profile is read live from the file
 * (REM-239): a change of the practitioner applies at the next resolution,
 * with no new validation. The preferences are empty: nothing stores the tastes
 * of a patient yet (REM-199). The place to read them is here.
 */
export const loadProtocolSources = async (
  actor: Actor,
  patientId: Id,
): Promise<Result<ProtocolSources>> => {
  const loaded = await loadPatientSafety(actor, patientId);
  if (!loaded.ok) {
    return loaded;
  }
  const validated = await getValidatedProtocol(actor, patientId);
  if (!validated.ok) {
    return validated;
  }
  const riskProfile = await getPatientRiskProfile(actor, patientId);
  if (!riskProfile.ok) {
    return riskProfile;
  }
  return ok({
    ...loaded.data,
    validated: validated.data,
    preferences: noPreferences,
    safetyExtras: { ...noSafetyExtras, riskProfile: riskProfile.data },
  });
};
