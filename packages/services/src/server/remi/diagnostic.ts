/**
 * The diagnostic view of the engine — REM-212. It reads the journal of REMI
 * (`remi_runs`, `remi_stage_records`) for the console: for one run, the
 * resolved protocol that REMI received, each stage, each check and its reason.
 *
 * For the operator only (Jamie, 2026-11-30, Q4): the role `admin`, the REMI
 * team. A practitioner does not read it, and the patient never does. Each
 * function checks the role again, as the page does, and a refusal is
 * `not_permitted`: the page answers it with the not-found page, so it does not
 * say that the view exists (as « Modèles d'IA » does).
 *
 * The journal holds no prompt, no raw reply and no text of the patient. What
 * the view shows is what it holds, with the working name of the patient. An
 * admin who opens a run is a read of patient data: it writes the audit event
 * `remi_run.opened` with the run and the working name (D-32).
 */

import { z } from "zod";
import {
  resolvedProtocolSchema,
  type ResolvedProtocol,
} from "@remi/agent";

import type {
  RemiRun,
  RemiStageRecord,
} from "../../db/models/remi-run";
import type { OperatorRole } from "../../db/models/operator";
import type { PatientProfile } from "../../db/models/patient-profile";
import { getDatabase } from "../../db/client";
import { recordAuditEvent } from "../../db/services/audit";
import {
  getRemiRun,
  listRecentRemiRuns,
  listRemiStageRecords,
} from "../../db/services/remi-journal";
import { canManageOperators } from "../../shared/operator";
import { err, ok, type Result } from "../../shared/result";
import type { Id } from "../../types";

/** The console account that asks. The service reads its role, never a flag. */
export type DiagnosticOperator = {
  id: Id;
  email: string;
  name: string;
  role: OperatorRole;
};

const NOT_ADMIN = () =>
  err("not_permitted", "only the REMI team reads the diagnostic view");

const isAdmin = (operator: DiagnosticOperator) =>
  canManageOperators(operator.role);

/** The latest runs: the view shows no more. */
export const DIAGNOSTIC_RUN_LIMIT = 50;

export type DiagnosticRunRow = {
  run: RemiRun;
  /** The working name of the patient. Null when the file is gone. */
  pseudonym: string | null;
};

const pseudonymsOf = async (ids: readonly Id[]) => {
  const profiles = getDatabase().collection<PatientProfile>("patient_profiles");
  const names = new Map<Id, string | null>();
  for (const id of new Set(ids)) {
    names.set(id, (await profiles.findById(id))?.pseudonym ?? null);
  }
  return names;
};

/** The latest runs of every patient, newest first. Admin only. */
export const listDiagnosticRuns = async (
  operator: DiagnosticOperator,
): Promise<Result<DiagnosticRunRow[]>> => {
  if (!isAdmin(operator)) {
    return NOT_ADMIN();
  }
  const runs = await listRecentRemiRuns(DIAGNOSTIC_RUN_LIMIT);
  const names = await pseudonymsOf(runs.map((run) => run.patientId));
  return ok(runs.map((run) => ({ run, pseudonym: names.get(run.patientId) ?? null })));
};

export type DiagnosticStage = {
  record: RemiStageRecord;
  /** `fail` when one check failed, as the row says. */
  failedChecks: number;
};

export type DiagnosticRun = {
  run: RemiRun;
  pseudonym: string | null;
  /** The stages in the order of writing. */
  stages: DiagnosticStage[];
  /**
   * The resolved protocol that the run received, as the journal keeps it (each
   * text of the patient replaced). Null when the run has no such stage, or when
   * its output is not a resolved protocol of a shape that this code reads.
   */
  resolvedProtocol: ResolvedProtocol | null;
};

/** One run with its stages, its checks and the protocol that it received. */
export const getDiagnosticRun = async (
  operator: DiagnosticOperator,
  runId: Id,
): Promise<Result<DiagnosticRun>> => {
  if (!isAdmin(operator)) {
    return NOT_ADMIN();
  }
  // An id that is not a UUID is a missing run: the database would refuse it.
  if (!z.uuid().safeParse(runId).success) {
    return err("not_found", "no such run");
  }
  const run = await getRemiRun(runId);
  if (!run) {
    return err("not_found", "no such run");
  }
  const records = await listRemiStageRecords(run.id);
  const pseudonym = (await pseudonymsOf([run.patientId])).get(run.patientId);
  const resolved = records.find(
    (record) => record.stage === "protocole/01-resoudre",
  );
  const parsed = resolvedProtocolSchema.safeParse(resolved?.output);
  await recordAuditEvent({
    actor: { id: operator.id, email: operator.email, name: operator.name },
    action: "remi_run.opened",
    targetType: "patient",
    targetId: run.patientId,
    targetLabel: pseudonym ?? "",
    detail: JSON.stringify({ run: run.id, flow: run.flow }),
  });
  return ok({
    run,
    pseudonym: pseudonym ?? null,
    stages: records.map((record) => ({
      record,
      failedChecks: record.checks.filter((check) => check.result === "fail")
        .length,
    })),
    resolvedProtocol: parsed.success ? parsed.data : null,
  });
};
