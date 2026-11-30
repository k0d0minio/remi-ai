/**
 * The safety data of a patient, as the compatibility gate reads it — REM-57,
 * REM-212. One pure function builds it from the questionnaire answers, the
 * checked boxes and the evictions. `server/patient-safety.ts` (the suggestion)
 * and the recap of the activation both call it, so the two read a patient the
 * same way.
 *
 * The allergies, the intolerances, the coeliac flag and the diet are the
 * patient's own declaration and apply at once (D-30). The coeliac flag is the
 * practitioner's confirmation (REM-165): a patient who names the disease in the
 * pathologies, with no answer of the practitioner yet, is read as coeliac
 * (`strictGlutenApplies`).
 *
 * Isomorphic and pure: no I/O and no clock.
 */

import type {
  PatientSafetyData,
  TotalEviction,
} from "../ai/compatibility";
import type { PatientAllergen, PatientQuestionnaire } from "../db/models/patient-questionnaire";
import { strictGlutenApplies } from "./celiac-mention";

export const patientSafetyData = (
  answers: PatientQuestionnaire,
  allergens: readonly Pick<
    PatientAllergen,
    "kind" | "key" | "subKey" | "otherText"
  >[],
  evictions: readonly TotalEviction[],
): PatientSafetyData => ({
  allergens: allergens.map((row) => ({
    kind: row.kind,
    key: row.key,
    subKey: row.subKey,
    otherText: row.otherText,
  })),
  noKnownAllergies: answers.noKnownAllergies,
  noKnownIntolerances: answers.noKnownIntolerances,
  celiacDisease: strictGlutenApplies(answers) ? true : answers.celiacDisease,
  diet: answers.diet,
  evictions,
});
