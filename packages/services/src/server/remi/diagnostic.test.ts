import { beforeAll, describe, expect, it } from "vitest";
import { redactResolvedProtocol } from "@remi/agent";

import { getDatabase, registerDatabase } from "../../db/client";
import type { AuditEvent } from "../../db/models/audit-event";
import { systemActor } from "../../db/services/access";
import { createPatient } from "../../db/services/patients";
import {
  finishRemiRun,
  startRemiRun,
  writeRemiStageRecord,
} from "../../db/services/remi-journal";
import {
  createMemoryDatabase,
  testPractitionerId,
} from "../../db/test-helpers";
import {
  DIAGNOSTIC_RUN_LIMIT,
  getDiagnosticRun,
  listDiagnosticRuns,
  type DiagnosticOperator,
} from "./diagnostic";
import { resolveProtocol } from "./protocol/resolve";
import { TODAY, fullSnapshot, glutenAllergy, versionOf } from "./protocol/test-fixtures";

const admin: DiagnosticOperator = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "jamie@example.com",
  name: "Jamie",
  role: "admin",
};

const practitioner: DiagnosticOperator = {
  id: testPractitionerId,
  email: "morgane@example.com",
  name: "Morgane",
  role: "practitioner",
};

let patientId: string;
let runId: string;

const auditEvents = async () =>
  (
    await getDatabase()
      .collection<AuditEvent>("audit_events")
      .findMany({ action: "remi_run.opened" }, { limit: 500 })
  ).items;

beforeAll(async () => {
  registerDatabase(createMemoryDatabase());
  const created = await createPatient(systemActor, {
    practitionerId: testPractitionerId,
    pseudonym: "Claire",
  });
  if (!created.ok) {
    throw new Error("test patient not created");
  }
  patientId = created.data.id;

  const run = await startRemiRun({
    flow: "meal",
    patientId,
    protocolVersionId: null,
    trigger: "patient",
  });
  runId = run.id;
  const resolved = resolveProtocol({
    date: TODAY,
    validated: versionOf(fullSnapshot, 4),
    safety: glutenAllergy,
    dietNote: null,
  });
  const versions = {
    contract: "c1",
    prompt: null,
    protocol: 4,
    resolvedProtocolSchema: 1,
    model: null,
  };
  await writeRemiStageRecord({
    runId,
    stage: "protocole/01-resoudre",
    attempt: 1,
    kind: "code",
    inputHash: "h1",
    versions,
    output: redactResolvedProtocol(resolved),
    checks: [{ id: "snapshot-parses", result: "pass", reason: null }],
    outcome: "pass",
  });
  await writeRemiStageRecord({
    runId,
    stage: "meal/02-control",
    attempt: 1,
    kind: "code",
    inputHash: "h2",
    versions,
    output: { status: "answered" },
    checks: [
      { id: "improvement-passes-gate", result: "fail", reason: "gate_incompatible" },
      { id: "improvement-is-new", result: "pass", reason: "not_applicable" },
    ],
    outcome: "fail",
  });
  await finishRemiRun(runId, "done");
});

describe("the diagnostic view is for the operator only (Q4, criterion 14)", () => {
  it("lists the runs for an admin, with the working name of the patient", async () => {
    const listed = await listDiagnosticRuns(admin);

    expect(listed.ok).toBe(true);
    if (listed.ok) {
      expect(listed.data).toHaveLength(1);
      expect(listed.data[0]).toMatchObject({
        pseudonym: "Claire",
        run: { id: runId, flow: "meal", status: "done" },
      });
    }
  });

  it("refuses a practitioner, for the list and for a run, as not permitted", async () => {
    const listed = await listDiagnosticRuns(practitioner);
    const opened = await getDiagnosticRun(practitioner, runId);

    expect(listed).toMatchObject({ ok: false, error: "not_permitted" });
    expect(opened).toMatchObject({ ok: false, error: "not_permitted" });
  });

  it("gives a practitioner nothing of the run, not even that it exists", async () => {
    const opened = await getDiagnosticRun(practitioner, runId);
    const missing = await getDiagnosticRun(practitioner, "no-such-run");

    expect(JSON.stringify(opened)).not.toContain("Claire");
    expect(JSON.stringify(opened)).not.toContain(runId);
    // The same answer for a run that exists and for one that does not.
    expect(opened).toEqual(missing);
  });

  it("writes no audit event for a refusal", async () => {
    await getDiagnosticRun(practitioner, runId);

    expect(await auditEvents()).toEqual([]);
  });
});

describe("a run in the diagnostic view", () => {
  it("shows the resolved protocol that REMI received, with no text of the patient", async () => {
    const opened = await getDiagnosticRun(admin, runId);

    expect(opened.ok).toBe(true);
    if (!opened.ok) {
      return;
    }
    expect(opened.data.resolvedProtocol).toMatchObject({
      schemaVersion: 1,
      protocolVersion: { number: 4 },
      parameters: { energyKcal: 1900, proteinGrams: 90 },
    });
    expect(opened.data.pseudonym).toBe("Claire");
  });

  it("shows each stage in the order of writing, with each check and its reason", async () => {
    const opened = await getDiagnosticRun(admin, runId);

    expect(opened.ok).toBe(true);
    if (!opened.ok) {
      return;
    }
    expect(opened.data.stages.map((stage) => stage.record.stage)).toEqual([
      "protocole/01-resoudre",
      "meal/02-control",
    ]);
    expect(opened.data.stages.map((stage) => stage.failedChecks)).toEqual([0, 1]);
    expect(opened.data.stages[1]?.record.checks[0]).toEqual({
      id: "improvement-passes-gate",
      result: "fail",
      reason: "gate_incompatible",
    });
  });

  it("writes an audit event when an admin opens a run (D-32)", async () => {
    const before = (await auditEvents()).length;

    await getDiagnosticRun(admin, runId);

    const events = await auditEvents();
    expect(events).toHaveLength(before + 1);
    expect(events.at(-1)).toMatchObject({
      action: "remi_run.opened",
      actorId: admin.id,
      actorName: "Jamie",
      targetType: "patient",
      targetId: patientId,
      targetLabel: "Claire",
    });
    expect(events.at(-1)?.detail).toBe(
      JSON.stringify({ run: runId, flow: "meal" }),
    );
  });

  it("answers not found for a run that does not exist, with no audit event", async () => {
    const before = (await auditEvents()).length;

    const missing = await getDiagnosticRun(admin, "no-such-run");

    expect(missing).toMatchObject({ ok: false, error: "not_found" });
    expect(await auditEvents()).toHaveLength(before);
  });

  it("has no resolved protocol for a run that did not resolve one", async () => {
    const other = await startRemiRun({
      flow: "meal",
      patientId,
      protocolVersionId: null,
      trigger: "operator",
    });

    const opened = await getDiagnosticRun(admin, other.id);

    expect(opened.ok && opened.data.resolvedProtocol).toBeNull();
    expect(opened.ok && opened.data.stages).toEqual([]);
  });

  it("limits the list to the latest runs", () => {
    expect(DIAGNOSTIC_RUN_LIMIT).toBe(50);
  });
});
