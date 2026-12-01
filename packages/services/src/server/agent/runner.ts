/**
 * The runner of the steps of `@remi/agent` — REM-188, REM-212.
 *
 * `@remi/agent` has the pure half: it reads the order of a flow from the
 * numbers of the step folders (`flowOrder`), reads the contract of the step,
 * refuses an input that the contract does not name, and gives the two texts
 * of the call (`prepareCall`). This file has the other half: the call of the
 * AI seam, and the journal.
 * It is here, and not in `@remi/agent`, because the seam, the settings and the
 * database are in this package, and `@remi/agent` imports no package of the
 * repo. The dependency stays app → `@remi/services` → `@remi/agent`.
 *
 * The runner has no business rule. It adds no check on the reply, no retry
 * and no timeout, and it decides no next step. The contract says what a step
 * does when a check fails (`## On failure`), and the service that calls carries
 * it out. The service gives the steps to a run, and does its checks in code
 * after each generation as a code step (D-16).
 *
 * The journal (REM-212) is opt-in: a flow started with `options.journal` writes
 * one row for the run (`remi_runs`) and one row for each step (`remi_stage_records`):
 * the versions, the hash of the inputs, the result of each check, the attempt,
 * the tokens and the duration. No row holds a prompt, a raw reply or a text of
 * the patient: the hash stands for the inputs, and `options.keep` of a step
 * says which part of its output is stored. A failed write of the journal is
 * logged by class name and never changes the answer: the patient gets their
 * answer without the journal, and the gap is visible in the log.
 *
 * The journal is off the path of the answer: the rows wait in memory, and
 * `finish` writes them after the answer is computed (see `startFlow`). No
 * write counts against the budget of the model call.
 *
 * A step that finds a row `pass` with the same key and the same hash gives back
 * the stored output and does not call the model. The key is the run, the step
 * and the attempt. A flow that resumes (`options.resume`) is the replay.
 *
 * What a replay can reuse is the output that the row stores in full. A step
 * that stores a summary (`options.keep` gives a status and counts, as the
 * meal suggestion does, because its reply can quote the meal) is never reused:
 * its stored output does not satisfy the schema, so the model is called again.
 * Privacy wins over reuse (REM-212, finding F9).
 */

import {
  flowOrder,
  prepareCall,
  refuseUnnamedInputs,
  type CodeStep,
  type Step,
} from "@remi/agent";

import {
  generateJson,
  resolveModel,
  type GenerationInfo,
  type GenerationResult,
  type ModelRole,
} from "../../ai";
import type {
  RemiRunStatus,
  RemiRunTrigger,
  RemiStageCheck,
} from "../../db/models/remi-run";
import {
  findReusableStageRecord,
  finishRemiRun,
  nextStageAttempt,
  startRemiRun,
  writeRemiStageRecord,
  type StageWrite,
} from "../../db/services/remi-journal";
import { sha256Hex } from "../../shared/sha256";
import { ok } from "../../shared/result";
import type { Id } from "../../types";
import { roleModel } from "../ai-models";

export type RunOptions<Output = unknown> = {
  /**
   * The model of the step's role, as the caller read it with `stepModel()`.
   * Unset: the seam uses the code default of the role.
   */
  model?: string;
  /**
   * The part of the output that the journal stores. A step whose output holds
   * a text of the patient or of the model gives a summary (a status and
   * counts). Unset: the journal stores no output for this step. A stored output
   * is used again by a replay only when it satisfies the schema of the step.
   */
  keep?: (output: Output) => unknown;
};

/** The model that an admin set in the console for the role of this step. */
export const stepModel = (step: { contract: { role: ModelRole } }) =>
  roleModel(step.contract.role);

export type FlowJournal = {
  patientId: Id;
  /** The validated version that the run reads, or null. */
  protocolVersionId: Id | null;
  trigger: RemiRunTrigger;
  /** What the rows say about the data of the run. */
  versions: {
    /** The number of the validated version of the protocol. */
    protocol: number | null;
    /** The version of the shape of the resolved protocol. */
    resolvedProtocolSchema: number | null;
  };
};

export type FlowOptions = {
  /** Write the journal. Unset: the run writes no row. */
  journal?: FlowJournal;
  /**
   * The run to continue. The steps that already passed with the same inputs
   * give back their output, and a step with other inputs is a new attempt.
   */
  resume?: Id;
  /** The other flows whose steps this run may take, in their own order. */
  uses?: readonly string[];
};

/** What a code step gives back to the runner. */
export type CodeResult<Output> = {
  output: Output;
  /** One result for each check of the contract, and no other. */
  checks: readonly RemiStageCheck[];
  /** The part of the output that the journal stores. Unset: nothing. */
  kept?: unknown;
};

/** The same text for the same value, whatever the order of the keys. */
const canonical = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(canonical);
  }
  if (value instanceof Map) {
    return canonical([...value]);
  }
  if (value instanceof Set) {
    return canonical([...value]);
  }
  if (value !== null && typeof value === "object" && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value)
        .filter((entry) => entry[1] !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([key, entry]) => [key, canonical(entry)]),
    );
  }
  return value;
};

/** The hash of the inputs of a step. Only the hash goes in the journal. */
export const hashInputs = (inputs: object) =>
  sha256Hex(JSON.stringify(canonical(inputs)));

/** A short hash that names a version of a contract or of a prompt. */
const shortHash = (text: string) => sha256Hex(text).slice(0, 12);

/** The log line of a journal write that failed: the class name only. */
const journalFailed = (operation: string, error: unknown) => {
  console.error(
    JSON.stringify({
      event: "remi.journal",
      operation,
      outcome: "error",
      errorName: error instanceof Error ? error.name : "UnknownError",
    }),
  );
};

/** A row of the journal that waits for the end of the run. */
type QueuedStage = Omit<StageWrite, "runId" | "attempt">;

/**
 * One run of a flow. `run` makes one model call for one step, and `runCode`
 * does a step that no model calls. The steps of a run come in the order of
 * their folders: both throw for a step of another flow, for a step that the run
 * already made, and for a step before one that the run already made. A second
 * attempt of a flow is a new run.
 *
 * Both throw for a programmer's error only: the order, an input that the
 * contract of the step does not name, or the checks of a code step that are not
 * the checks of its contract. A failed generation is a `Result`, as for each
 * call of the seam.
 *
 * The journal is off the path of the answer. A step puts its row in a queue in
 * memory and the answer goes on. `finish` writes the rows of the run, in order:
 * the caller does not wait for it, and gives its promise to `after()` of Next.js
 * or to a test (`keepAlive` of the suggestion). The one read that a step can
 * make before its call is the replay lookup, and only a flow that resumes a run
 * makes it. A fresh run has no row to find, so a fresh run reads nothing.
 */
export const startFlow = (flow: string, options: FlowOptions = {}) => {
  const { journal } = options;
  const allowed = new Set([flow, ...(options.uses ?? [])]);
  const orders = new Map<string, ReturnType<typeof flowOrder>>();
  const take = (stepId: string) => {
    const stepFlow = stepId.split("/")[0] ?? "";
    if (!allowed.has(stepFlow)) {
      throw new Error(`${stepId}: this step is not in the flow ${flow}`);
    }
    const order = orders.get(stepFlow) ?? flowOrder(stepFlow);
    orders.set(stepFlow, order);
    order.take(stepId);
  };

  const startedAt = new Date();
  const queue: QueuedStage[] = [];
  // The row of the run, made by the first flush. A failed write turns the
  // journal off for this run.
  let runPromise: Promise<Id | null> | null = null;
  const ensureRun = (): Promise<Id | null> => {
    runPromise ??= (async () => {
      if (!journal) {
        return null;
      }
      if (options.resume !== undefined) {
        return options.resume;
      }
      try {
        const row = await startRemiRun({
          flow,
          patientId: journal.patientId,
          protocolVersionId: journal.protocolVersionId,
          trigger: journal.trigger,
          startedAt,
        });
        return row.id;
      } catch (error) {
        journalFailed("start-run", error);
        return null;
      }
    })();
    return runPromise;
  };

  const attemptOf = async (runId: Id, stage: string) => {
    // A fresh run has one row for each step. Only a resumed run can have more.
    if (options.resume === undefined) {
      return 1;
    }
    try {
      return await nextStageAttempt(runId, stage);
    } catch (error) {
      journalFailed("next-attempt", error);
      return 1;
    }
  };

  // The flushes run one after the other, so two calls never write a row twice.
  let tail: Promise<void> = Promise.resolve();
  const flush = (): Promise<void> => {
    tail = tail.then(async () => {
      if (!journal || queue.length === 0) {
        return;
      }
      const runId = await ensureRun();
      const rows = queue.splice(0, queue.length);
      if (runId === null) {
        return;
      }
      for (const row of rows) {
        try {
          await writeRemiStageRecord({
            ...row,
            runId,
            attempt: await attemptOf(runId, row.stage),
          });
        } catch (error) {
          journalFailed("write-stage", error);
        }
      }
    });
    return tail;
  };

  let finished = false;
  const enqueue = (row: QueuedStage) => {
    if (!journal) {
      return;
    }
    queue.push(row);
    // A row that comes after the end (a call that ended after its timeout)
    // is written at once: nothing else will flush it.
    if (finished) {
      void flush();
    }
  };

  return {
    /** The id of the row of the run, or null when the run has no journal. */
    runId: async () => {
      await flush();
      return ensureRun();
    },

    run: async <Inputs extends object, Output>(
      step: Step<Inputs, Output>,
      inputs: Inputs,
      stepOptions: RunOptions<Output> = {},
    ): Promise<GenerationResult<Output>> => {
      take(step.id);
      const call = prepareCall(step, inputs);
      const seen: { info: GenerationInfo | null } = { info: null };
      const generate = () =>
        generateJson(call.prompt, step.schema, {
          role: call.role,
          ...(stepOptions.model === undefined ? {} : { model: stepOptions.model }),
          system: call.system,
          maxTokens: call.maxTokens,
          step: call.step,
          onComplete: (info) => {
            seen.info = info;
          },
        });

      const inputHash = journal ? hashInputs(inputs) : "";

      // The replay: only a run that resumes has rows to find.
      if (journal && options.resume !== undefined) {
        try {
          const reusable = await findReusableStageRecord(
            options.resume,
            step.id,
            inputHash,
          );
          const stored = reusable
            ? step.schema.safeParse(reusable.output)
            : null;
          if (stored?.success) {
            return ok(stored.data);
          }
        } catch (error) {
          journalFailed("find-reusable", error);
        }
      }

      const result = await generate();
      const info = seen.info;
      if (journal) {
        enqueue({
          stage: step.id,
          kind: "model",
          inputHash,
          versions: {
            contract: shortHash(JSON.stringify(step.contract)),
            prompt: shortHash(step.system),
            protocol: journal.versions.protocol,
            resolvedProtocolSchema: journal.versions.resolvedProtocolSchema,
            model:
              info?.model ?? stepOptions.model ?? resolveModel(step.contract.role),
          },
          output:
            result.ok && stepOptions.keep ? stepOptions.keep(result.data) : null,
          // The seam does the check of the schema. The contract names it.
          checks: step.contract.checks.includes("reply-matches-schema")
            ? [
                {
                  id: "reply-matches-schema",
                  result: result.ok ? "pass" : "fail",
                  reason: result.ok ? null : result.error,
                },
              ]
            : [],
          outcome: result.ok ? "pass" : "fail",
          tokensIn: info?.inputTokens ?? null,
          tokensOut: info?.outputTokens ?? null,
          // No price table yet: the cost stays empty rather than guessed.
          costMicros: null,
          durationMs: info?.durationMs ?? null,
        });
      }
      return result;
    },

    runCode: async <Inputs extends object, Output>(
      step: CodeStep<Inputs, Output>,
      inputs: Inputs,
      execute: () => CodeResult<Output> | Promise<CodeResult<Output>>,
    ): Promise<Output> => {
      take(step.id);
      refuseUnnamedInputs(step, inputs);
      const started = Date.now();
      const done = await execute();

      // Each check of the contract has one result, and there is no other.
      const declared = new Set(step.contract.checks);
      const reported = done.checks.map((check) => check.id);
      if (
        reported.length !== declared.size ||
        reported.some((id) => !declared.has(id)) ||
        new Set(reported).size !== reported.length
      ) {
        throw new Error(
          `${step.id}: the checks of the code are not the checks of the contract`,
        );
      }

      if (journal) {
        enqueue({
          stage: step.id,
          kind: step.contract.kind,
          inputHash: hashInputs(inputs),
          versions: {
            contract: shortHash(JSON.stringify(step.contract)),
            prompt: null,
            protocol: journal.versions.protocol,
            resolvedProtocolSchema: journal.versions.resolvedProtocolSchema,
            model: null,
          },
          output: done.kept ?? null,
          checks: done.checks,
          outcome: done.checks.every((check) => check.result === "pass")
            ? "pass"
            : "fail",
          durationMs: Date.now() - started,
        });
      }
      return done.output;
    },

    /**
     * Writes the rows of the run and closes it. It never rejects: a failed
     * write is logged by class name. The caller does not wait for it on the
     * path of an answer.
     */
    finish: async (status: Exclude<RemiRunStatus, "running">) => {
      if (!journal) {
        return;
      }
      await flush();
      finished = true;
      const runId = await ensureRun();
      if (runId === null) {
        return;
      }
      try {
        await finishRemiRun(runId, status);
      } catch (error) {
        journalFailed("finish-run", error);
      }
    },
  };
};
