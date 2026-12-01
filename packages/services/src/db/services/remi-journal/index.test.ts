import { beforeAll, describe, expect, it } from "vitest";

import { registerDatabase } from "../../client";
import { createMemoryDatabase } from "../../test-helpers";
import {
  findReusableStageRecord,
  finishRemiRun,
  getRemiRun,
  listRecentRemiRuns,
  listRemiRunsOfPatient,
  listRemiStageRecords,
  nextStageAttempt,
  startRemiRun,
  writeRemiStageRecord,
  type StageWrite,
} from "./index";

const PATIENT = "11111111-1111-4111-8111-111111111111";
const OTHER_PATIENT = "22222222-2222-4222-8222-222222222222";
const THIRD_PATIENT = "33333333-3333-4333-8333-333333333333";

// One database for the file. Each test uses its own patient or its own run.
beforeAll(() => {
  registerDatabase(createMemoryDatabase());
});

const stage = (runId: string, patch: Partial<StageWrite> = {}): StageWrite => ({
  runId,
  stage: "meal/01-suggest",
  attempt: 1,
  kind: "model",
  inputHash: "hash-a",
  versions: {
    contract: "c1",
    prompt: "p1",
    protocol: 2,
    resolvedProtocolSchema: 1,
    model: "acme/small",
  },
  output: { understood: true },
  checks: [{ id: "reply-matches-schema", result: "pass", reason: null }],
  outcome: "pass",
  ...patch,
});

const start = (patientId = PATIENT) =>
  startRemiRun({
    flow: "meal",
    patientId,
    protocolVersionId: null,
    trigger: "patient",
  });

describe("the runs", () => {
  it("starts a run that is running, with no end", async () => {
    const run = await start();

    expect(run).toMatchObject({
      flow: "meal",
      patientId: PATIENT,
      trigger: "patient",
      status: "running",
      endedAt: null,
    });
  });

  it("finishes a run with its status and its end date", async () => {
    const run = await start();

    await finishRemiRun(run.id, "done");

    const read = await getRemiRun(run.id);
    expect(read?.status).toBe("done");
    expect(read?.endedAt).toBeInstanceOf(Date);
  });

  it("lists the runs of one patient, and the recent runs of all", async () => {
    const mine = await start(THIRD_PATIENT);
    const other = await start(OTHER_PATIENT);

    const ofPatient = await listRemiRunsOfPatient(THIRD_PATIENT);
    expect(ofPatient.map((run) => run.id)).toEqual([mine.id]);
    expect((await listRecentRemiRuns()).map((run) => run.id)).toEqual(
      expect.arrayContaining([mine.id, other.id]),
    );
  });
});

describe("the stage records", () => {
  it("writes a record with the versions, the hash, the checks and the outcome", async () => {
    const run = await start();

    await writeRemiStageRecord(stage(run.id, { tokensIn: 120, tokensOut: 30 }));

    const [record] = await listRemiStageRecords(run.id);
    expect(record).toMatchObject({
      runId: run.id,
      stage: "meal/01-suggest",
      attempt: 1,
      kind: "model",
      inputHash: "hash-a",
      outcome: "pass",
      tokensIn: 120,
      tokensOut: 30,
      costMicros: null,
    });
    expect(record?.versions).toMatchObject({ prompt: "p1", model: "acme/small" });
    expect(record?.checks).toEqual([
      { id: "reply-matches-schema", result: "pass", reason: null },
    ]);
  });

  it("numbers the attempts of a stage from 1", async () => {
    const run = await start();
    expect(await nextStageAttempt(run.id, "meal/01-suggest")).toBe(1);

    await writeRemiStageRecord(stage(run.id));
    await writeRemiStageRecord(stage(run.id, { attempt: 2, inputHash: "b" }));

    expect(await nextStageAttempt(run.id, "meal/01-suggest")).toBe(3);
    expect(await nextStageAttempt(run.id, "meal/02-control")).toBe(1);
  });

  it("gives a record to reuse for the same stage and the same hash", async () => {
    const run = await start();
    await writeRemiStageRecord(stage(run.id));

    const reusable = await findReusableStageRecord(
      run.id,
      "meal/01-suggest",
      "hash-a",
    );

    expect(reusable?.output).toEqual({ understood: true });
  });

  it("gives no record to reuse for another hash, a failed record or another run", async () => {
    const run = await start();
    const other = await start();
    await writeRemiStageRecord(stage(run.id));
    await writeRemiStageRecord(
      stage(other.id, { outcome: "fail", inputHash: "hash-a" }),
    );

    expect(
      await findReusableStageRecord(run.id, "meal/01-suggest", "hash-b"),
    ).toBeNull();
    expect(
      await findReusableStageRecord(other.id, "meal/01-suggest", "hash-a"),
    ).toBeNull();
    expect(
      await findReusableStageRecord(other.id, "meal/02-control", "hash-a"),
    ).toBeNull();
  });

  it("reuses the latest attempt only", async () => {
    const run = await start();
    await writeRemiStageRecord(stage(run.id));
    await writeRemiStageRecord(
      stage(run.id, { attempt: 2, inputHash: "hash-b", outcome: "fail" }),
    );

    expect(
      await findReusableStageRecord(run.id, "meal/01-suggest", "hash-a"),
    ).toBeNull();
  });
});
