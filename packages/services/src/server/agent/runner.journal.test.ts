import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";
import type { CodeStep, Step } from "@remi/agent";
import { z } from "zod";

import type {
  ProviderReply,
  ProviderRequest,
  TextProvider,
} from "../../ai/index";
import type { DatabaseClient } from "../../db/client";
import type { FlowJournal } from "./runner";

/**
 * The journal of the runner (REM-212) with a fake provider and the in-memory
 * database: no network, no key and no driver. The registries are module state,
 * thus each test loads a fresh copy of every module and registers a new
 * database in it.
 */
const load = async (wrap?: (database: DatabaseClient) => DatabaseClient) => {
  vi.resetModules();
  const seam = await import("../../ai/index");
  const client = await import("../../db/client");
  const helpers = await import("../../db/test-helpers");
  const journal = await import("../../db/services/remi-journal");
  const runner = await import("./runner");
  const database = helpers.createMemoryDatabase();
  client.registerDatabase(wrap ? wrap(database) : database);
  return { seam, database, journal, ...runner };
};

const fakeProvider = (
  reply: ProviderReply | Error,
  seen: ProviderRequest[] = [],
): TextProvider => ({
  name: "fake",
  generateText: async (request) => {
    seen.push(request);
    if (reply instanceof Error) {
      throw reply;
    }
    return reply;
  },
});

type Inputs = { food: string };

const step: Step<Inputs, { title: string }> = {
  id: "test/01-title",
  contract: {
    kind: "model",
    inputs: ["food"],
    output: ["title"],
    checks: ["reply-matches-schema"],
    validatedBy: "automatic",
    onFailure: "stop",
    role: "fast",
    maxTokens: 256,
  },
  system: "Tu écris un titre.",
  schema: z.object({ title: z.string() }),
  render: (inputs) => `Aliment : ${inputs.food}`,
};

type CheckInputs = { answer: string };

const codeStep: CodeStep<CheckInputs, { status: string }> = {
  id: "test/02-check",
  contract: {
    kind: "code",
    inputs: ["answer"],
    output: ["status"],
    checks: ["answer-is-short", "answer-has-text"],
    validatedBy: "automatic",
    onFailure: "skip-item",
  },
  schema: z.object({ status: z.string() }),
};

const PATIENT = "11111111-1111-4111-8111-111111111111";

const journalOf = (): FlowJournal => ({
  patientId: PATIENT,
  protocolVersionId: null,
  trigger: "patient",
  versions: { protocol: 3, resolvedProtocolSchema: 1 },
});

const REPLY: ProviderReply = {
  text: '{"title":"Poêlée de courgettes"}',
  inputTokens: 120,
  outputTokens: 30,
};

let info: MockInstance;
let error: MockInstance;

beforeEach(() => {
  info = vi.spyOn(console, "info").mockImplementation(() => {});
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the journal of a model step", () => {
  it("writes a run and a stage record with the versions, the hash, the check and the tokens", async () => {
    const { seam, journal, startFlow } = await load();
    seam.registerTextProvider(fakeProvider(REPLY));
    const flow = startFlow("test", { journal: journalOf() });

    await flow.run(step, { food: "courgette" }, { model: "acme/small" });
    await flow.finish("done");

    const runId = await flow.runId();
    expect(runId).not.toBeNull();
    const run = await journal.getRemiRun(runId ?? "");
    expect(run).toMatchObject({
      flow: "test",
      patientId: PATIENT,
      trigger: "patient",
      status: "done",
    });
    const [record] = await journal.listRemiStageRecords(runId ?? "");
    expect(record).toMatchObject({
      stage: "test/01-title",
      attempt: 1,
      kind: "model",
      outcome: "pass",
      tokensIn: 120,
      tokensOut: 30,
      costMicros: null,
    });
    expect(record?.inputHash).toMatch(/^[0-9a-f]{64}$/);
    expect(record?.versions).toMatchObject({
      model: "acme/small",
      protocol: 3,
      resolvedProtocolSchema: 1,
    });
    expect(record?.versions.prompt).toMatch(/^[0-9a-f]{12}$/);
    expect(record?.versions.contract).toMatch(/^[0-9a-f]{12}$/);
    expect(record?.checks).toEqual([
      { id: "reply-matches-schema", result: "pass", reason: null },
    ]);
  });

  it("names the model that ran, the code default with no setting", async () => {
    const { seam, journal, startFlow } = await load();
    seam.registerTextProvider(fakeProvider(REPLY));
    const flow = startFlow("test", { journal: journalOf() });

    await flow.run(step, { food: "courgette" });

    const [record] = await journal.listRemiStageRecords(
      (await flow.runId()) ?? "",
    );
    expect(record?.versions.model).toBe(seam.MODELS.fast);
  });

  it("keeps no prompt, no raw reply and no text of the patient", async () => {
    const { seam, database, startFlow } = await load();
    seam.registerTextProvider(
      fakeProvider({ text: '{"title":"REPLY-SECRET"}', inputTokens: 1 }),
    );
    const flow = startFlow("test", { journal: journalOf() });

    await flow.run(step, { food: "MEAL-SECRET" });
    await flow.finish("done");

    for (const table of ["remi_runs", "remi_stage_records"]) {
      const rows = (await database.collection(table).findMany({})).items;
      expect(rows.length).toBeGreaterThan(0);
      const text = JSON.stringify(rows);
      expect(text).not.toContain("MEAL-SECRET");
      expect(text).not.toContain("REPLY-SECRET");
      expect(text).not.toContain("Tu écris un titre");
      expect(text).not.toContain("Aliment :");
    }
  });

  it("stores the part of the output that the step names, and nothing by default", async () => {
    const { seam, journal, startFlow } = await load();
    seam.registerTextProvider(fakeProvider(REPLY));
    const none = startFlow("test", { journal: journalOf() });
    const some = startFlow("test", { journal: journalOf() });

    await none.run(step, { food: "courgette" });
    await some.run(
      step,
      { food: "courgette" },
      { keep: (output) => ({ titleLength: output.title.length }) },
    );

    const [kept] = await journal.listRemiStageRecords((await some.runId()) ?? "");
    const [dropped] = await journal.listRemiStageRecords(
      (await none.runId()) ?? "",
    );
    expect(dropped?.output).toBeNull();
    expect(kept?.output).toEqual({
      titleLength: "Poêlée de courgettes".length,
    });
  });

  it("writes a failed record when the reply does not satisfy the schema", async () => {
    const { seam, journal, startFlow } = await load();
    seam.registerTextProvider(fakeProvider({ text: '{"titre":"x"}' }));
    const flow = startFlow("test", { journal: journalOf() });

    const result = await flow.run(step, { food: "courgette" });
    await flow.finish("failed");

    expect(result).toMatchObject({ ok: false, error: "schema_fail" });
    const [record] = await journal.listRemiStageRecords(
      (await flow.runId()) ?? "",
    );
    expect(record).toMatchObject({ outcome: "fail" });
    expect(record?.checks).toEqual([
      { id: "reply-matches-schema", result: "fail", reason: "schema_fail" },
    ]);
    const run = await journal.getRemiRun((await flow.runId()) ?? "");
    expect(run?.status).toBe("failed");
  });

  it("writes no row for a flow that has no journal", async () => {
    const { seam, database, startFlow } = await load();
    seam.registerTextProvider(fakeProvider(REPLY));

    await startFlow("test").run(step, { food: "courgette" });

    expect((await database.collection("remi_runs").findMany({})).items).toEqual(
      [],
    );
    expect(
      (await database.collection("remi_stage_records").findMany({})).items,
    ).toEqual([]);
  });
});

describe("the journal is off the path of the answer (REM-212)", () => {
  it("makes no call to the database while the steps run, and writes the rows at the end", async () => {
    const calls: string[] = [];
    const { seam, journal, startFlow } = await load((database) => ({
      ...database,
      collection: ((name: string) => {
        calls.push(name);
        return database.collection(name);
      }) as DatabaseClient["collection"],
    }));
    seam.registerTextProvider(fakeProvider(REPLY));
    const flow = startFlow("test", { journal: journalOf() });

    await flow.run(step, { food: "courgette" });
    await flow.runCode(
      codeStep,
      { answer: "short" },
      () => ({
        output: { status: "answered" },
        checks: [
          { id: "answer-is-short", result: "pass", reason: null },
          { id: "answer-has-text", result: "pass", reason: null },
        ],
      }),
    );

    // The answer is there, and the journal has not touched the database.
    expect(calls).toEqual([]);

    await flow.finish("done");

    expect(calls.length).toBeGreaterThan(0);
    const rows = await journal.listRemiStageRecords((await flow.runId()) ?? "");
    expect(rows.map((row) => row.stage)).toEqual([
      "test/01-title",
      "test/02-check",
    ]);
  });

  it("does not wait for the journal: a database that is slow does not delay the answer", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { seam, journal, startFlow } = await load((database) => ({
      ...database,
      collection: ((name: string) => {
        const real = database.collection(name);
        return {
          ...real,
          insert: async (doc: Parameters<typeof real.insert>[0]) => {
            await gate;
            return real.insert(doc);
          },
        };
      }) as DatabaseClient["collection"],
    }));
    seam.registerTextProvider(fakeProvider(REPLY));
    const flow = startFlow("test", { journal: journalOf() });

    const answer = await flow.run(step, { food: "courgette" });
    const writing = flow.finish("done");

    expect(answer.ok).toBe(true);
    expect(await journal.listRecentRemiRuns()).toEqual([]);
    release();
    await writing;
    expect(await journal.listRecentRemiRuns()).toHaveLength(1);
  });

  it("writes at once a row that comes after the end of the run", async () => {
    const { seam, journal, startFlow } = await load();
    let finishModel: (reply: ProviderReply) => void = () => {};
    seam.registerTextProvider({
      name: "late",
      generateText: () =>
        new Promise<ProviderReply>((resolve) => {
          finishModel = resolve;
        }),
    });
    const flow = startFlow("test", { journal: journalOf() });

    const pending = flow.run(step, { food: "courgette" });
    await flow.finish("failed");
    finishModel(REPLY);
    await pending;
    const runId = (await flow.runId()) ?? "";

    expect(await journal.listRemiStageRecords(runId)).toHaveLength(1);
  });
});

describe("the replay of a step (REM-212, criterion 11)", () => {
  const keepAll = { keep: (output: { title: string }) => output };

  it("gives back the stored output for the same key and the same hash, with no call of the model", async () => {
    const { seam, journal, startFlow } = await load();
    const seen: ProviderRequest[] = [];
    seam.registerTextProvider(fakeProvider(REPLY, seen));
    const first = startFlow("test", { journal: journalOf() });
    const firstResult = await first.run(step, { food: "courgette" }, keepAll);
    const runId = (await first.runId()) ?? "";

    const replay = startFlow("test", { journal: journalOf(), resume: runId });
    const replayed = await replay.run(step, { food: "courgette" }, keepAll);

    expect(seen).toHaveLength(1);
    expect(replayed).toEqual(firstResult);
    expect(replayed).toEqual({
      ok: true,
      data: { title: "Poêlée de courgettes" },
    });
    expect(await journal.listRemiStageRecords(runId)).toHaveLength(1);
  });

  it("calls the model again for another hash, as a new attempt", async () => {
    const { seam, journal, startFlow } = await load();
    const seen: ProviderRequest[] = [];
    seam.registerTextProvider(fakeProvider(REPLY, seen));
    const first = startFlow("test", { journal: journalOf() });
    await first.run(step, { food: "courgette" }, keepAll);
    const runId = (await first.runId()) ?? "";

    const replay = startFlow("test", { journal: journalOf(), resume: runId });
    await replay.run(step, { food: "carotte" }, keepAll);
    await replay.finish("done");

    expect(seen).toHaveLength(2);
    const records = await journal.listRemiStageRecords(runId);
    expect(records.map((record) => record.attempt)).toEqual([1, 2]);
    expect(records[0]?.inputHash).not.toBe(records[1]?.inputHash);
  });

  it("calls the model again when the stored output is only a summary", async () => {
    const { seam, startFlow } = await load();
    const seen: ProviderRequest[] = [];
    seam.registerTextProvider(fakeProvider(REPLY, seen));
    const first = startFlow("test", { journal: journalOf() });
    await first.run(
      step,
      { food: "courgette" },
      { keep: () => ({ titleLength: 22 }) },
    );
    const runId = (await first.runId()) ?? "";

    const replay = startFlow("test", { journal: journalOf(), resume: runId });
    await replay.run(step, { food: "courgette" });

    expect(seen).toHaveLength(2);
  });

  it("calls the model again after a step that failed", async () => {
    const { seam, startFlow } = await load();
    const seen: ProviderRequest[] = [];
    seam.registerTextProvider(fakeProvider({ text: "not json" }, seen));
    const first = startFlow("test", { journal: journalOf() });
    await first.run(step, { food: "courgette" }, keepAll);
    const runId = (await first.runId()) ?? "";
    seam.registerTextProvider(fakeProvider(REPLY, seen));

    const replay = startFlow("test", { journal: journalOf(), resume: runId });
    const result = await replay.run(step, { food: "courgette" }, keepAll);

    expect(seen).toHaveLength(2);
    expect(result.ok).toBe(true);
  });

  it("reads the same inputs as the same hash, whatever the order of the keys", async () => {
    const { hashInputs } = await load();

    expect(hashInputs({ a: 1, b: { c: 2, d: [1, 2] } })).toBe(
      hashInputs({ b: { d: [1, 2], c: 2 }, a: 1 }),
    );
    expect(hashInputs({ a: 1 })).not.toBe(hashInputs({ a: 2 }));
    expect(hashInputs({ a: undefined, b: 1 })).toBe(hashInputs({ b: 1 }));
  });
});

describe("the journal of a code step", () => {
  const execute = (answer: string) => () => ({
    output: { status: "answered" },
    checks: [
      {
        id: "answer-is-short",
        result: answer.length < 10 ? ("pass" as const) : ("fail" as const),
        reason: answer.length < 10 ? null : "too_long",
      },
      { id: "answer-has-text", result: "pass" as const, reason: null },
    ],
    kept: { status: "answered" },
  });

  it("writes the kind, the result of each check and the output that the step keeps", async () => {
    const { journal, startFlow } = await load();
    const flow = startFlow("test", { journal: journalOf() });

    const output = await flow.runCode(
      codeStep,
      { answer: "short" },
      execute("short"),
    );

    expect(output).toEqual({ status: "answered" });
    const [record] = await journal.listRemiStageRecords(
      (await flow.runId()) ?? "",
    );
    expect(record).toMatchObject({
      stage: "test/02-check",
      kind: "code",
      outcome: "pass",
      output: { status: "answered" },
      tokensIn: null,
    });
    expect(record?.versions).toMatchObject({ prompt: null, model: null });
    expect(record?.checks.map((check) => check.id)).toEqual([
      "answer-is-short",
      "answer-has-text",
    ]);
  });

  it("fails the outcome when a check fails, and keeps the reason code", async () => {
    const { journal, startFlow } = await load();
    const flow = startFlow("test", { journal: journalOf() });

    await flow.runCode(
      codeStep,
      { answer: "a much too long answer" },
      execute("a much too long answer"),
    );

    const [record] = await journal.listRemiStageRecords(
      (await flow.runId()) ?? "",
    );
    expect(record?.outcome).toBe("fail");
    expect(record?.checks[0]).toEqual({
      id: "answer-is-short",
      result: "fail",
      reason: "too_long",
    });
  });

  it("refuses code that does not report the checks of its contract", async () => {
    const { startFlow } = await load();

    await expect(
      startFlow("test").runCode(codeStep, { answer: "x" }, () => ({
        output: { status: "answered" },
        checks: [{ id: "answer-is-short", result: "pass", reason: null }],
      })),
    ).rejects.toThrow("the checks of the code are not the checks of the contract");
    await expect(
      startFlow("test").runCode(codeStep, { answer: "x" }, () => ({
        output: { status: "answered" },
        checks: [
          { id: "answer-is-short", result: "pass", reason: null },
          { id: "answer-has-text", result: "pass", reason: null },
          { id: "another-check", result: "pass", reason: null },
        ],
      })),
    ).rejects.toThrow("the checks of the code are not the checks of the contract");
  });

  it("refuses an input that the contract does not name, before it runs the code", async () => {
    const { startFlow } = await load();
    const code = vi.fn(execute("x"));
    const inputs = { answer: "x", name: "A" } as CheckInputs;

    await expect(startFlow("test").runCode(codeStep, inputs, code)).rejects.toThrow(
      "the contract does not name the input name",
    );
    expect(code).not.toHaveBeenCalled();
  });

  it("takes the steps of a flow that the run uses, each in its own order", async () => {
    const { seam, journal, startFlow } = await load();
    seam.registerTextProvider(fakeProvider(REPLY));
    const prelude: CodeStep<CheckInputs, { status: string }> = {
      ...codeStep,
      id: "prelude/01-check",
    };
    const flow = startFlow("test", { journal: journalOf(), uses: ["prelude"] });

    await flow.runCode(prelude, { answer: "x" }, execute("x"));
    await flow.run(step, { food: "courgette" });
    await flow.runCode(codeStep, { answer: "x" }, execute("x"));

    const records = await journal.listRemiStageRecords(
      (await flow.runId()) ?? "",
    );
    expect(records.map((record) => record.stage)).toEqual([
      "prelude/01-check",
      "test/01-title",
      "test/02-check",
    ]);
    // A step of a flow that the run does not use is refused.
    await expect(
      startFlow("test").runCode(prelude, { answer: "x" }, execute("x")),
    ).rejects.toThrow("this step is not in the flow test");
  });
});

describe("a journal that fails", () => {
  it("does not change the answer, and logs the class name of the error only", async () => {
    // A database that refuses every collection: the journal cannot write.
    const { seam, startFlow } = await load((database) => ({
      ...database,
      collection: () => {
        throw new TypeError("DB-SECRET down");
      },
    }));
    seam.registerTextProvider(fakeProvider(REPLY));
    const flow = startFlow("test", { journal: journalOf() });

    const result = await flow.run(step, { food: "courgette" });
    await flow.finish("done");

    expect(result).toEqual({
      ok: true,
      data: { title: "Poêlée de courgettes" },
    });
    const lines = error.mock.calls.map((call) => String(call[0]));
    expect(lines.some((line) => line.includes('"event":"remi.journal"'))).toBe(
      true,
    );
    expect(lines.some((line) => line.includes('"errorName":"TypeError"'))).toBe(
      true,
    );
    for (const line of lines) {
      expect(line).not.toContain("DB-SECRET");
    }
    expect(info).toHaveBeenCalled();
  });
});
