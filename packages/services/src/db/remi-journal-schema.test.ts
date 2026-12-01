import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";

import { remiRuns, remiStageRecords } from "./schema";

/**
 * The schema of the journal of the engine (REM-212), read from the schema and
 * from the checked-in migration. The tables of the journal go with the file of
 * the patient: Jamie answered Q3 on 2026-11-30 « aussi longtemps que le
 * dossier du patient ». The memory client of the other tests checks no foreign
 * key, so this test is the one that holds the cascade.
 */
const MIGRATIONS = new URL("./migrations/", import.meta.url);
const read = (name: string) =>
  readFileSync(fileURLToPath(new URL(name, MIGRATIONS)), "utf8");

const foreignKeys = (table: typeof remiRuns | typeof remiStageRecords) =>
  getTableConfig(table).foreignKeys.map((key) => {
    const reference = key.reference();
    return {
      column: reference.columns[0]?.name,
      to: getTableConfig(reference.foreignTable).name,
      onDelete: key.onDelete,
    };
  });

describe("the tables of the journal", () => {
  it("names the two tables of the design", () => {
    expect(getTableConfig(remiRuns).name).toBe("remi_runs");
    expect(getTableConfig(remiStageRecords).name).toBe("remi_stage_records");
  });

  it("deletes the runs with the patient (Q3)", () => {
    expect(foreignKeys(remiRuns)).toContainEqual({
      column: "patient_id",
      to: "patient_profiles",
      onDelete: "cascade",
    });
  });

  it("deletes the stage records with their run, thus with the patient (Q3)", () => {
    expect(foreignKeys(remiStageRecords)).toEqual([
      { column: "run_id", to: "remi_runs", onDelete: "cascade" },
    ]);
  });

  it("keeps a run when the version of the protocol that it read goes", () => {
    expect(foreignKeys(remiRuns)).toContainEqual({
      column: "protocol_version_id",
      to: "protocol_versions",
      onDelete: "set null",
    });
  });

  it("has one row for each attempt of a stage of a run", () => {
    const unique = getTableConfig(remiStageRecords).indexes.find(
      (index) => index.config.unique,
    );

    expect(unique?.config.columns.map((column) => (column as { name: string }).name)).toEqual([
      "run_id",
      "stage",
      "attempt",
    ]);
  });

  it("has no column for a prompt, a raw reply or a text of the patient", () => {
    const columns = [
      ...getTableConfig(remiRuns).columns,
      ...getTableConfig(remiStageRecords).columns,
    ].map((column) => column.name);

    for (const name of columns) {
      expect(name).not.toMatch(/prompt|reply|raw|text|meal|free/);
    }
  });
});

describe("the migration of the journal", () => {
  const sql = read("0048_remi_journal.sql");
  const journal = JSON.parse(read("meta/_journal.json")) as {
    entries: { idx: number; tag: string; when: number }[];
  };

  it("creates the two tables", () => {
    expect(sql).toContain('CREATE TABLE "remi_runs"');
    expect(sql).toContain('CREATE TABLE "remi_stage_records"');
  });

  it("deletes the rows with the patient in the database too", () => {
    expect(sql).toContain(
      'ADD CONSTRAINT "remi_runs_patient_id_patient_profiles_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient_profiles"("id") ON DELETE cascade',
    );
    expect(sql).toContain(
      'ADD CONSTRAINT "remi_stage_records_run_id_remi_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."remi_runs"("id") ON DELETE cascade',
    );
  });

  it("is entry 48 of the journal, after every migration before it", () => {
    const entry = journal.entries.find(
      (candidate) => candidate.tag === "0048_remi_journal",
    );
    const before = journal.entries.filter(
      (candidate) => candidate.idx < (entry?.idx ?? 0),
    );
    const after = journal.entries.filter(
      (candidate) => candidate.idx > (entry?.idx ?? 0),
    );

    expect(entry?.idx).toBe(48);
    expect(before.every((other) => other.when < (entry?.when ?? 0))).toBe(true);
    // A later migration (REM-239 adds 0049) comes after it.
    expect(after.every((other) => other.when > (entry?.when ?? 0))).toBe(true);
  });

  it("has a snapshot that holds the two tables", () => {
    const snapshot = JSON.parse(read("meta/0048_snapshot.json")) as {
      tables: Record<string, unknown>;
      prevId: string;
    };
    const previous = JSON.parse(read("meta/0047_snapshot.json")) as {
      id: string;
    };

    expect(Object.keys(snapshot.tables)).toEqual(
      expect.arrayContaining(["public.remi_runs", "public.remi_stage_records"]),
    );
    expect(snapshot.prevId).toBe(previous.id);
  });
});
