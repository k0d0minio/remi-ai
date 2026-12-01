import { beforeAll, describe, expect, it } from "vitest";
import { registerDatabase } from "../../client";
import {
  createMemoryDatabase,
  practitionerActor,
  testPractitionerId,
} from "../../test-helpers";
import { patientActor, systemActor } from "../access";
import { createPatient } from "../patients";
import {
  getPatientCookingProfile,
  getPatientCookingProfileForGeneration,
  setPatientCookingProfile,
} from "./index";

const holder = practitionerActor();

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

let patientId: string;
let otherId: string;

beforeAll(async () => {
  registerDatabase(createMemoryDatabase());
  patientId = await newPatient("Claire");
  otherId = await newPatient("Bruno");
});

describe("the cooking profile of a patient", () => {
  it("has no answer on a new file", async () => {
    const read = await getPatientCookingProfile(holder, patientId);
    expect(read.ok && read.data).toEqual({
      answers: { saute: null, rawProtein: null, sauce: null },
      equipment: [],
      cuisines: [],
    });
  });

  it("gives generation level 1 and the basic equipment with no answer", async () => {
    const read = await getPatientCookingProfileForGeneration(
      systemActor,
      patientId,
    );
    expect(read.ok && read.data).toEqual({
      level: 1,
      levelIsDefault: true,
      equipment: ["oven", "hob"],
      equipmentIsDefault: true,
      cuisines: [],
    });
  });

  it("keeps what the patient saves", async () => {
    const saved = await setPatientCookingProfile(
      patientActor(patientId),
      patientId,
      {
        answers: { saute: true, rawProtein: true, sauce: true },
        equipment: ["oven", "microwave"],
        cuisines: ["mediterranean"],
      },
    );
    expect(saved.ok).toBe(true);
    const read = await getPatientCookingProfile(holder, patientId);
    expect(read.ok && read.data).toEqual({
      answers: { saute: true, rawProtein: true, sauce: true },
      equipment: ["oven", "microwave"],
      cuisines: ["mediterranean"],
    });
    const resolved = await getPatientCookingProfileForGeneration(
      systemActor,
      patientId,
    );
    expect(resolved.ok && resolved.data.level).toBe(3);
    expect(resolved.ok && resolved.data.equipment).toEqual([
      "oven",
      "microwave",
    ]);
  });

  it("goes back to the basic equipment when the patient clears the list", async () => {
    await setPatientCookingProfile(patientActor(patientId), patientId, {
      answers: { saute: true, rawProtein: true, sauce: true },
      equipment: [],
      cuisines: [],
    });
    const resolved = await getPatientCookingProfileForGeneration(
      systemActor,
      patientId,
    );
    expect(resolved.ok && resolved.data.equipment).toEqual(["oven", "hob"]);
    expect(resolved.ok && resolved.data.equipmentIsDefault).toBe(true);
  });

  it("refuses a value outside the lists", async () => {
    const saved = await setPatientCookingProfile(
      patientActor(patientId),
      patientId,
      {
        answers: { saute: true, rawProtein: null, sauce: null },
        equipment: ["barbecue"],
        cuisines: [],
      },
    );
    expect(saved.ok).toBe(false);
    expect(!saved.ok && saved.error).toBe("invalid_input");
  });

  it("refuses the practitioner and REMI as writers", async () => {
    const entry = {
      answers: { saute: false, rawProtein: false, sauce: false },
      equipment: [],
      cuisines: [],
    };
    const byPractitioner = await setPatientCookingProfile(
      holder,
      patientId,
      entry,
    );
    expect(!byPractitioner.ok && byPractitioner.error).toBe("not_found");
    const bySystem = await setPatientCookingProfile(
      systemActor,
      patientId,
      entry,
    );
    expect(!bySystem.ok && bySystem.error).toBe("not_found");
  });

  it("refuses a patient who writes another file", async () => {
    const saved = await setPatientCookingProfile(
      patientActor(patientId),
      otherId,
      {
        answers: { saute: true, rawProtein: null, sauce: null },
        equipment: [],
        cuisines: [],
      },
    );
    expect(!saved.ok && saved.error).toBe("not_found");
  });
});
