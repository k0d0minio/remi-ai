import type { Id } from "../../../types";
import { getDatabase, type DatabaseClient } from "../../client";
import type {
  RemiRun,
  RemiRunStatus,
  RemiRunTrigger,
  RemiStageCheck,
  RemiStageKind,
  RemiStageOutcome,
  RemiStageRecord,
  RemiStageVersions,
} from "../../models/remi-run";

/**
 * The storage of the journal of the engine — REM-212. A run is one execution of
 * a flow, and a stage record is one execution of one step of it.
 *
 * This file checks no permission: the runner of `server/agent` writes, and
 * `server/remi/diagnostic.ts` reads for the console and checks the role there.
 * No function holds a prompt, a raw reply or a text of the patient, and the
 * types have no field for one.
 *
 * The rows are kept as long as the file of the patient and go with it: both
 * tables cascade from `patient_profiles` (`.icm/docs/RETENTION.md`).
 */

const runs = (db: DatabaseClient = getDatabase()) =>
  db.collection<RemiRun>("remi_runs");

const stages = (db: DatabaseClient = getDatabase()) =>
  db.collection<RemiStageRecord>("remi_stage_records");

/** A run has a few stages, and a stage a few attempts. One page is enough. */
const PAGE = 200;

export type RunStart = {
  flow: string;
  patientId: Id;
  protocolVersionId: Id | null;
  trigger: RemiRunTrigger;
  /** When the flow started. The row is written later, off the path of the answer. */
  startedAt?: Date;
};

export const startRemiRun = ({
  startedAt,
  ...start
}: RunStart): Promise<RemiRun> =>
  runs().insert({
    ...start,
    status: "running",
    startedAt: startedAt ?? new Date(),
    endedAt: null,
  });

export const finishRemiRun = (
  runId: Id,
  status: Exclude<RemiRunStatus, "running">,
): Promise<RemiRun | null> =>
  runs().update(runId, { status, endedAt: new Date() });

export const getRemiRun = (runId: Id): Promise<RemiRun | null> =>
  runs().findById(runId);

/**
 * The stage records of a run, in the order of writing. The sort is stable, so
 * two rows of the same millisecond keep the order that the store gave.
 */
export const listRemiStageRecords = async (
  runId: Id,
): Promise<RemiStageRecord[]> => {
  const page = await stages().findMany({ runId }, { limit: PAGE });
  return [...page.items].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );
};

/**
 * The record that a replay can use: the latest attempt of the stage in this
 * run, if it passed and its inputs have the same hash. A record that failed,
 * or that has other inputs, is not used.
 */
export const findReusableStageRecord = async (
  runId: Id,
  stage: string,
  inputHash: string,
): Promise<RemiStageRecord | null> => {
  const page = await stages().findMany({ runId, stage }, { limit: PAGE });
  const latest = [...page.items].sort((a, b) => b.attempt - a.attempt)[0];
  return latest && latest.outcome === "pass" && latest.inputHash === inputHash
    ? latest
    : null;
};

/** The number of the next attempt of a stage in a run, from 1. */
export const nextStageAttempt = async (
  runId: Id,
  stage: string,
): Promise<number> => {
  const page = await stages().findMany({ runId, stage }, { limit: PAGE });
  return page.items.reduce((max, row) => Math.max(max, row.attempt), 0) + 1;
};

export type StageWrite = {
  runId: Id;
  stage: string;
  attempt: number;
  kind: RemiStageKind;
  inputHash: string;
  versions: RemiStageVersions;
  /** Structured, with no text of the patient. Null: nothing to keep. */
  output: unknown;
  checks: readonly RemiStageCheck[];
  outcome: RemiStageOutcome;
  tokensIn?: number | null;
  tokensOut?: number | null;
  costMicros?: number | null;
  durationMs?: number | null;
  actor?: Record<string, string> | null;
};

export const writeRemiStageRecord = (
  write: StageWrite,
): Promise<RemiStageRecord> =>
  stages().insert({
    runId: write.runId,
    stage: write.stage,
    attempt: write.attempt,
    kind: write.kind,
    inputHash: write.inputHash,
    versions: write.versions,
    output: write.output ?? null,
    checks: [...write.checks],
    outcome: write.outcome,
    tokensIn: write.tokensIn ?? null,
    tokensOut: write.tokensOut ?? null,
    costMicros: write.costMicros ?? null,
    durationMs: write.durationMs ?? null,
    actor: write.actor ?? null,
  });

/** The runs of a patient, the latest first. */
export const listRemiRunsOfPatient = async (
  patientId: Id,
  limit = 50,
): Promise<RemiRun[]> => {
  const page = await runs().findMany({ patientId }, { limit });
  return [...page.items].sort(
    (a, b) => b.startedAt.getTime() - a.startedAt.getTime(),
  );
};

/**
 * The latest runs of every patient, for the diagnostic view of the console.
 * The caller is an admin: the check is in `server/remi/diagnostic.ts`.
 */
export const listRecentRemiRuns = async (limit = 50): Promise<RemiRun[]> => {
  const page = await runs().findMany({}, { limit });
  return [...page.items].sort(
    (a, b) => b.startedAt.getTime() - a.startedAt.getTime(),
  );
};
