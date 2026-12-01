import { beforeAll, describe, expect, it } from "vitest";

import { getDatabase, registerDatabase } from "../../../db/client";
import type {
  PatientAllergen,
  PatientQuestionnaire,
} from "../../../db/models/patient-questionnaire";
import type { PatientCalculation } from "../../../db/models/patient-calculation";
import type { PatientProfile } from "../../../db/models/patient-profile";
import {
  createMemoryDatabase,
  practitionerActor,
  testPractitionerId,
} from "../../../db/test-helpers";
import { systemActor } from "../../../db/services/access";
import { savePatientFoodDirectives } from "../../../db/services/patient-food-directives";
import { setPatientRiskFlag } from "../../../db/services/patient-risk-profile";
import { addPatientRecommendation } from "../../../db/services/patient-recommendations";
import { createPatient } from "../../../db/services/patients";
import { validateProtocol } from "../../../db/services/protocol-versions";
import type { FoodDirectiveDraft } from "../../../shared/food-directives";
import { loadProtocolSources } from "./load";
import { resolveProtocol } from "./resolve";
import { TODAY } from "./test-fixtures";

/**
 * The resolved protocol read from the database (REM-212, criterion 2): what the
 * patient changes is in the next value with no new validation, and every other
 * change waits for the next validated version.
 */
const practitioner = {
  id: testPractitionerId,
  email: "morgane@example.test",
  name: "Morgane",
};
const holder = practitionerActor();

/** The questionnaire answers are columns of the profile row. */
type ProfileRow = Pick<PatientProfile, "id" | "fileStatus"> &
  Partial<
    Pick<PatientQuestionnaire, "noKnownAllergies" | "noKnownIntolerances" | "diet">
  >;

const profiles = () => getDatabase().collection<ProfileRow>("patient_profiles");

const draft = (
  kind: FoodDirectiveDraft["kind"],
  term: string,
  rest: Partial<FoodDirectiveDraft> = {},
): FoodDirectiveDraft => ({
  kind,
  term,
  limitLevel: null,
  startsOn: null,
  endsOn: null,
  durable: false,
  ...rest,
});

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

const resolvedNow = async () => {
  const sources = await loadProtocolSources(holder, patientId);
  if (!sources.ok) {
    throw new Error(sources.message);
  }
  return resolveProtocol({
    date: TODAY,
    validated: sources.data.validated,
    safety: sources.data.safety,
    dietNote: sources.data.dietNote,
    preferences: sources.data.preferences,
    safetyExtras: sources.data.safetyExtras,
  });
};

const evictionsOf = (value: Awaited<ReturnType<typeof resolvedNow>>) =>
  value.safety.exclusions
    .filter((entry) => entry.kind === "eviction")
    .map((entry) => [entry.label, entry.source]);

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
  await profiles().update(patientId, {
    fileStatus: "to_validate",
    noKnownAllergies: true,
    noKnownIntolerances: true,
    diet: "omnivore",
  });
});

describe("the resolved protocol of a patient, read from the database", () => {
  it("has level 1 and the diet only before the first validation", async () => {
    const value = await resolvedNow();

    expect(value.protocolVersion).toBeNull();
    expect(value.frame.diet.key).toBe("omnivore");
    expect(value.frame.recommendations).toEqual([]);
  });

  it("keeps the working copy out of the value until the validation", async () => {
    await addPatientRecommendation(holder, patientId, {
      category: "nutrition",
      title: "Un légume à chaque repas",
    });
    await savePatientFoodDirectives(holder, patientId, practitioner, [
      draft("limit", "sucre", { limitLevel: "reduce" }),
      draft("exclude", "kiwi", { durable: true }),
    ]);

    const value = await resolvedNow();

    expect(value.protocolVersion).toBeNull();
    expect(value.frame.recommendations).toEqual([]);
    expect(value.frame.limits).toEqual([]);
    // The one exception: the stricter set wins (Q8). An eviction of the working
    // copy applies at once, and it says that it is not validated.
    expect(evictionsOf(value)).toEqual([
      ["Éviction totale demandée par le praticien : kiwi", "live"],
    ]);
  });

  it("has the content of the version after the validation, with its id", async () => {
    const validated = await validateProtocol(holder, patientId, practitioner);
    expect(validated.ok).toBe(true);

    const sources = await loadProtocolSources(holder, patientId);
    expect(sources.ok && sources.data.validated?.id).toBe(
      validated.ok ? validated.data.id : "",
    );
    const value = await resolvedNow();

    expect(value.protocolVersion?.number).toBe(1);
    expect(value.frame.recommendations).toEqual([
      { title: "Un légume à chaque repas", detail: "" },
    ]);
    expect(value.frame.limits).toEqual([
      { term: "sucre", status: "resolved", level: "reduce" },
    ]);
    // Validated now, and listed once: the live copy is the same eviction.
    expect(evictionsOf(value)).toEqual([
      ["Éviction totale demandée par le praticien : kiwi", "validated"],
    ]);
  });

  it("shows an allergy and a diet that the patient changed, with no new validation", async () => {
    await getDatabase()
      .collection<PatientAllergen>("patient_allergens")
      .insert({
        patientId,
        kind: "allergy",
        key: "peanuts",
        subKey: null,
        otherText: null,
      });
    await profiles().update(patientId, {
      noKnownAllergies: false,
      diet: "vegan",
    });

    const value = await resolvedNow();

    expect(value.protocolVersion?.number).toBe(1);
    expect(value.safety.exclusions.map((entry) => entry.label)).toContain(
      "Allergie : Arachides",
    );
    expect(value.frame.diet.key).toBe("vegan");
  });

  it("shows another change of the practitioner only after the next validation", async () => {
    await addPatientRecommendation(holder, patientId, {
      category: "nutrition",
      title: "Boire de l'eau",
    });
    await savePatientFoodDirectives(holder, patientId, practitioner, [
      draft("limit", "sucre", { limitLevel: "reduce" }),
      draft("exclude", "kiwi", { durable: true }),
      draft("exclude", "porc", { durable: true }),
    ]);

    const before = await resolvedNow();
    expect(before.protocolVersion?.number).toBe(1);
    expect(before.frame.recommendations).toHaveLength(1);
    // The eviction that is new applies at once, as a live one (Q8).
    expect(evictionsOf(before)).toEqual([
      ["Éviction totale demandée par le praticien : kiwi", "validated"],
      ["Éviction totale demandée par le praticien : porc", "live"],
    ]);

    const validated = await validateProtocol(holder, patientId, practitioner);
    expect(validated.ok).toBe(true);

    const after = await resolvedNow();
    expect(after.protocolVersion?.number).toBe(2);
    expect(after.frame.recommendations).toHaveLength(2);
    expect(evictionsOf(after).map((entry) => entry[1])).toEqual([
      "validated",
      "validated",
    ]);
    // The declaration of the patient stayed.
    expect(after.frame.diet.key).toBe("vegan");
  });

  it("has the risk profile of the file, with no new validation (REM-239)", async () => {
    expect((await resolvedNow()).safety.riskProfile.flags).toEqual([]);
    const version = (await resolvedNow()).protocolVersion?.number;

    await setPatientRiskFlag(
      holder,
      patientId,
      practitioner,
      "trouble-alimentaire",
      true,
    );
    await setPatientRiskFlag(holder, patientId, practitioner, "renal", true);
    await getDatabase()
      .collection<ProfileRow & { birthDate: string }>("patient_profiles")
      // 76 years old on TODAY.
      .update(patientId, { birthDate: "1950-06-15" });
    await validateEnergyWithSituation(patientId, "pregnancy_1");

    const all = await resolvedNow();
    expect(all.protocolVersion?.number).toBe(version);
    expect(all.safety.riskProfile.flags).toEqual([
      "grossesse",
      "trouble-alimentaire",
      "renal",
      "75-ans-et-plus",
    ]);

    await setPatientRiskFlag(holder, patientId, practitioner, "renal", false);
    expect((await resolvedNow()).safety.riskProfile.flags).not.toContain(
      "renal",
    );
  });

  it("answers as a missing file for an actor who does not hold the file", async () => {
    const stranger = await loadProtocolSources(
      {
        kind: "operator",
        id: "00000000-0000-4000-8000-000000000002",
        role: "practitioner",
        openedPatientIds: [],
      },
      patientId,
    );

    expect(stranger.ok).toBe(false);
  });
});
