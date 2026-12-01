import type { Entity, Id } from "../../types";

/**
 * The journal of the engine — REM-212. A run is one execution of a flow of
 * `@remi/agent`, and a stage record is one execution of one step of it.
 *
 * Neither holds a prompt, a raw reply or a text of the patient. The journal is
 * kept as long as the file of the patient and is deleted with it (Jamie,
 * 2026-11-30, Q3).
 */

export type RemiRunTrigger =
  | "patient"
  | "cron"
  | "protocol-validated"
  | "profile-changed"
  | "operator";

export type RemiRunStatus = "running" | "done" | "refused" | "failed";

export type RemiStageKind = "code" | "model" | "person";

export type RemiStageOutcome = "pass" | "fail" | "retry" | "waiting";

export type RemiRun = Entity & {
  flow: string;
  patientId: Id;
  /** The validated version that the run read, or null. */
  protocolVersionId: Id | null;
  trigger: RemiRunTrigger;
  status: RemiRunStatus;
  startedAt: Date;
  endedAt: Date | null;
};

/**
 * The result of one check of the contract. `reason` is a code, never a text:
 * a reason can name a rule, and it never quotes the meal or the reply.
 */
export type RemiStageCheck = {
  id: string;
  result: "pass" | "fail";
  reason: string | null;
};

/** What a step ran with. A value is null when the step has no such part. */
export type RemiStageVersions = {
  /** A short hash of the contract of the step. */
  contract: string;
  /** A short hash of the system text. Model steps only. */
  prompt: string | null;
  /** The number of the validated version of the protocol. */
  protocol: number | null;
  /** The shape of the resolved protocol that the step received. */
  resolvedProtocolSchema: number | null;
  /** The model id that ran. Model steps only. */
  model: string | null;
};

export type RemiStageRecord = Entity & {
  runId: Id;
  stage: string;
  attempt: number;
  kind: RemiStageKind;
  inputHash: string;
  versions: RemiStageVersions;
  output: unknown;
  checks: RemiStageCheck[];
  outcome: RemiStageOutcome;
  tokensIn: number | null;
  tokensOut: number | null;
  costMicros: number | null;
  durationMs: number | null;
  actor: Record<string, string> | null;
};
