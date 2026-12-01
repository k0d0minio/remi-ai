import { beforeAll, describe, expect, it } from "vitest";
import { getDatabase, registerDatabase } from "../../client";
import type { AuditEvent } from "../../models/audit-event";
import type { PatientCalculation } from "../../models/patient-calculation";
import type { PatientProfile } from "../../models/patient-profile";
import {
  createMemoryDatabase,
  practitionerActor,
  testPractitionerId,
} from "../../test-helpers";
import { operatorActor, patientActor, systemActor } from "../access";
import { createPatient } from "../patients";
import { getPatientRiskProfile, setPatientRiskFlag } from "./index";

const practitioner = {
  id: testPractitionerId,
  email: "morgane@example.test",
  name: "Morgane",
};

const holder = practitionerActor();

const otherPractitioner = operatorActor({
  id: "00000000-0000-4000-8000-000000000002",
  role: "practitioner",
});

const events = async (patientId: string) =>
  (
    await getDatabase()
      .collection<AuditEvent>("audit_events")
      .findMany({ action: "patient.risk_profile_changed" })
  ).items.filter((event) => event.targetId === patientId);

const newPatient = async (pseudonym: string) => {
  const created = await createPatient(systemActor, {
    practitionerId: testPractitionerId,
    pseudonym,
  });
  if (!created.ok) {
    throw new Error("test patient not created");
  }
  return created.data.id;
};

/** A validated calorie target with its « situation particulière » (REM-211). */
const validateEnergyWithSituation = async (
  patientId: string,
  specialSituation: string,
) => {
  await getDatabase()
    .collection<PatientCalculation>("patient_calculations")
    .insert({
      patientId,
      kind: "energy",
      estimatedValue: 2000,
      estimateParameters: null,
      estimatedAt: null,
      validatedValue: 2200,
      validationParameters: { specialSituation },
      validatedAt: new Date(),
      validatedBy: null,
      needsRevalidation: false,
    });
};

let patientId: string;

beforeAll(async () => {
  registerDatabase(createMemoryDatabase());
  patientId = await newPatient("Claire");
});

describe("the risk profile of a patient", () => {
  it("has no box ticked on a new file", async () => {
    const read = await getPatientRiskProfile(holder, patientId);
    expect(read.ok && read.data).toEqual({
      eatingDisorder: false,
      renal: false,
      specialSituation: null,
      birthDate: null,
    });
  });

  it("ticks and clears each box of the practitioner", async () => {
    const ticked = await setPatientRiskFlag(
      holder,
      patientId,
      practitioner,
      "trouble-alimentaire",
      true,
    );
    expect(ticked.ok && ticked.data.eatingDisorder).toBe(true);
    await setPatientRiskFlag(holder, patientId, practitioner, "renal", true);
    const both = await getPatientRiskProfile(holder, patientId);
    expect(both.ok && both.data).toMatchObject({
      eatingDisorder: true,
      renal: true,
    });

    await setPatientRiskFlag(holder, patientId, practitioner, "renal", false);
    const cleared = await getPatientRiskProfile(holder, patientId);
    expect(cleared.ok && cleared.data).toMatchObject({
      eatingDisorder: true,
      renal: false,
    });
  });

  it("writes one event for each change, with the flag and never the value", async () => {
    const all = await events(patientId);
    expect(all).toHaveLength(3);
    expect(all.map((event) => event.detail).sort()).toEqual([
      "renal",
      "renal",
      "trouble-alimentaire",
    ]);
    expect(all.every((event) => event.actorEmail === practitioner.email)).toBe(
      true,
    );
    expect(
      all.some((event) => /true|false|oui|non/i.test(event.detail)),
    ).toBe(false);
  });

  it("writes nothing and no event for a value that does not change", async () => {
    const same = await setPatientRiskFlag(
      holder,
      patientId,
      practitioner,
      "trouble-alimentaire",
      true,
    );
    expect(same.ok).toBe(true);
    expect(await events(patientId)).toHaveLength(3);
  });

  it("reads the situation of the validated calorie target and the birth date", async () => {
    await getDatabase()
      .collection<PatientProfile>("patient_profiles")
      .update(patientId, { birthDate: "1950-03-04" });
    await validateEnergyWithSituation(patientId, "pregnancy_2");
    const read = await getPatientRiskProfile(holder, patientId);
    expect(read.ok && read.data).toMatchObject({
      specialSituation: "pregnancy_2",
      birthDate: "1950-03-04",
    });
  });

  it("refuses a flag that is not a box of the practitioner", async () => {
    const refused = await setPatientRiskFlag(
      holder,
      patientId,
      practitioner,
      // @ts-expect-error -- a derived flag is not a box
      "grossesse",
      true,
    );
    expect(!refused.ok && refused.error).toBe("invalid_input");
  });

  it("refuses the patient, REMI and another practitioner as a missing file", async () => {
    const before = await getPatientRiskProfile(holder, patientId);
    for (const actor of [
      patientActor(patientId),
      systemActor,
      otherPractitioner,
    ]) {
      const refused = await setPatientRiskFlag(
        actor,
        patientId,
        practitioner,
        "renal",
        true,
      );
      expect(!refused.ok && refused.error).toBe("not_found");
    }
    expect(await getPatientRiskProfile(holder, patientId)).toEqual(before);
    const read = await getPatientRiskProfile(otherPractitioner, patientId);
    expect(!read.ok && read.error).toBe("not_found");
  });
});
