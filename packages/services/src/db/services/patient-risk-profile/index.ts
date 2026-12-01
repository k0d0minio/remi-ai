import { z } from "zod";
import { energyTargetParameters } from "../../../shared/energy";
import { err, ok, type Result } from "../../../shared/result";
import {
  isEnteredRiskFlag,
  type EnteredRiskFlag,
  type RiskProfileEntry,
} from "../../../shared/risk-profile";
import type { Id } from "../../../types";
import { getDatabase } from "../../client";
import type { Actor } from "../../models/actor";
import type { PatientCalculation } from "../../models/patient-calculation";
import type { PatientProfile } from "../../models/patient-profile";
import { byPatient, noSuchPatient } from "../access";
import { recordAuditEvent, type OperatorActor } from "../audit";

/**
 * The risk profile of a patient file — REM-239.
 *
 * The practitioner ticks two boxes on the file: « Antécédent de trouble
 * alimentaire » and « Maladie rénale ». The pregnancy flag comes from the
 * « situation particulière » that the practitioner gives with the calorie
 * target: the parameters of the validated `energy` row (REM-211). Nothing
 * writes `patient_profiles.special_situation`, so this service does not read
 * it. The age flag comes from the birth date. This service never writes the
 * situation or the date. `shared/risk-profile.ts` turns the entry into flags
 * on a given day.
 *
 * Only an operator who may write the file changes a box. A patient, a patient
 * link and REMI itself are refused. Each change writes one
 * `patient.risk_profile_changed` event that names the flag, never its value:
 * the trail holds no health data.
 *
 * The profile is level 1 of the resolved protocol. It applies at once, with
 * no new validation of the protocol, like an allergy.
 */

/** The columns that this service reads. `PatientProfile` lacks the last two. */
type RiskColumns = Pick<
  PatientProfile,
  "id" | "pseudonym" | "birthDate" | "lastEditedAt"
> & {
  riskEatingDisorder?: boolean | null;
  riskRenal?: boolean | null;
};

const profiles = () => getDatabase().collection<RiskColumns>("patient_profiles");

const calculations = () =>
  getDatabase().collection<PatientCalculation>("patient_calculations");

/** The situation of the validated calorie target. Null: none validated. */
const validatedSituationOf = async (patientId: Id): Promise<string | null> => {
  const [row] = (
    await calculations().findMany({ patientId, kind: "energy" }, { limit: 1 })
  ).items;
  if (!row || row.validatedValue === null) {
    return null;
  }
  return energyTargetParameters(row.validationParameters).specialSituation;
};

const uuidSchema = z.uuid();

/** The one column of each box, as a patch of the row. */
const patchOf = (
  flag: EnteredRiskFlag,
  active: boolean,
): Pick<RiskColumns, "riskEatingDisorder" | "riskRenal"> =>
  flag === "renal" ? { riskRenal: active } : { riskEatingDisorder: active };

const entryPatchOf = (
  flag: EnteredRiskFlag,
  active: boolean,
): Partial<RiskProfileEntry> =>
  flag === "renal" ? { renal: active } : { eatingDisorder: active };

const entryOf = (
  row: RiskColumns,
  specialSituation: string | null,
): RiskProfileEntry => ({
  eatingDisorder: row.riskEatingDisorder ?? false,
  renal: row.riskRenal ?? false,
  specialSituation,
  birthDate: row.birthDate ?? null,
});

const fileOf = async (patientId: Id): Promise<RiskColumns | null> =>
  uuidSchema.safeParse(patientId).success
    ? profiles().findById(patientId)
    : null;

/** What the file holds for the risk profile. A missing file is `not_found`. */
const unscopedGetPatientRiskProfile = async (
  patientId: Id,
): Promise<Result<RiskProfileEntry>> => {
  const file = await fileOf(patientId);
  return file
    ? ok(entryOf(file, await validatedSituationOf(patientId)))
    : noSuchPatient();
};

/**
 * Ticks or clears one box of the practitioner. A flag that is not one of the
 * two boxes is `invalid_input`, and nothing is written. A value that does not
 * change writes nothing and no event.
 */
const unscopedSetPatientRiskFlag = async (
  patientId: Id,
  operator: OperatorActor,
  flag: EnteredRiskFlag,
  active: boolean,
): Promise<Result<RiskProfileEntry>> => {
  if (!isEnteredRiskFlag(flag) || typeof active !== "boolean") {
    return err("invalid_input", "this is not a box of the risk profile");
  }
  const file = await fileOf(patientId);
  if (!file) {
    return noSuchPatient();
  }
  const before = entryOf(file, await validatedSituationOf(patientId));
  const current = flag === "renal" ? before.renal : before.eatingDisorder;
  if (current === active) {
    return ok(before);
  }
  const patch = patchOf(flag, active);
  await profiles().update(patientId, { ...patch, lastEditedAt: new Date() });
  await recordAuditEvent({
    actor: operator,
    action: "patient.risk_profile_changed",
    targetType: "patient",
    targetId: patientId,
    targetLabel: file.pseudonym,
    detail: flag,
  });
  return ok({ ...before, ...entryPatchOf(flag, active) });
};

/**
 * The scoped surface (story 3, D-27). The actor comes first, and
 * `db/services/access` checks it before the body runs. A refused call answers
 * as a missing file.
 */
export const getPatientRiskProfile = byPatient(
  "read",
  unscopedGetPatientRiskProfile,
  noSuchPatient,
);

const scopedSetPatientRiskFlag = byPatient(
  "write",
  unscopedSetPatientRiskFlag,
  noSuchPatient,
);

/**
 * Only the practitioner changes the risk profile. `byPatient` lets a patient
 * write their own file, so this check comes first: any actor that is not an
 * operator is refused as a missing file.
 */
export const setPatientRiskFlag = async (
  actor: Actor,
  patientId: Id,
  operator: OperatorActor,
  flag: EnteredRiskFlag,
  active: boolean,
): Promise<Result<RiskProfileEntry>> =>
  actor.kind === "operator"
    ? scopedSetPatientRiskFlag(actor, patientId, operator, flag, active)
    : noSuchPatient();
