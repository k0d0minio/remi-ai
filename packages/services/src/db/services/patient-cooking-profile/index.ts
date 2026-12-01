import { z } from "zod";
import {
  cuisineStyles,
  kitchenEquipment,
  resolveCookingProfile,
  type CookingProfileEntry,
  type CuisineStyle,
  type KitchenEquipment,
  type ResolvedCookingProfile,
} from "../../../shared/cooking-profile";
import { err, ok, type Result } from "../../../shared/result";
import type { Id } from "../../../types";
import { getDatabase } from "../../client";
import type { Actor } from "../../models/actor";
import { byPatient, noSuchPatient } from "../access";

/**
 * The cooking profile of a patient file — REM-199.
 *
 * The patient writes it in « Mes réglages en cuisine ». The practitioner
 * reads it on the file and does not change it. Recipe generation reads
 * `getPatientCookingProfileForGeneration`, which gives the defaults when the
 * patient gave no answer (`shared/cooking-profile.ts`).
 *
 * The columns are not on `PatientProfile`: this service is their one reader.
 * A row from before the migration has none of them, so each read falls back
 * to « no answer ».
 */
type CookingColumns = {
  id: Id;
  cookSaute?: boolean | null;
  cookRawProtein?: boolean | null;
  cookSauce?: boolean | null;
  kitchenEquipment?: string[] | null;
  cuisinePreferences?: string[] | null;
};

const profiles = () =>
  getDatabase().collection<CookingColumns>("patient_profiles");

const uuidSchema = z.uuid();

const entryOf = (row: CookingColumns): CookingProfileEntry => ({
  answers: {
    saute: row.cookSaute ?? null,
    rawProtein: row.cookRawProtein ?? null,
    sauce: row.cookSauce ?? null,
  },
  equipment: (row.kitchenEquipment ?? []).filter(
    (value): value is KitchenEquipment =>
      (kitchenEquipment as readonly string[]).includes(value),
  ),
  cuisines: (row.cuisinePreferences ?? []).filter(
    (value): value is CuisineStyle =>
      (cuisineStyles as readonly string[]).includes(value),
  ),
});

const fileOf = async (patientId: Id): Promise<CookingColumns | null> =>
  uuidSchema.safeParse(patientId).success
    ? profiles().findById(patientId)
    : null;

const answerSchema = z.boolean().nullable();

/** What the patient sends. A value outside the lists is refused. */
const entrySchema = z.object({
  answers: z.object({
    saute: answerSchema,
    rawProtein: answerSchema,
    sauce: answerSchema,
  }),
  equipment: z.array(z.enum(kitchenEquipment)).max(kitchenEquipment.length),
  cuisines: z.array(z.enum(cuisineStyles)).max(cuisineStyles.length),
});

const unscopedGetPatientCookingProfile = async (
  patientId: Id,
): Promise<Result<CookingProfileEntry>> => {
  const file = await fileOf(patientId);
  return file ? ok(entryOf(file)) : noSuchPatient();
};

const unscopedSetPatientCookingProfile = async (
  patientId: Id,
  input: unknown,
): Promise<Result<CookingProfileEntry>> => {
  const parsed = entrySchema.safeParse(input);
  if (!parsed.success) {
    return err("invalid_input", "this is not a cooking profile");
  }
  const file = await fileOf(patientId);
  if (!file) {
    return noSuchPatient();
  }
  const { answers, equipment, cuisines } = parsed.data;
  const updated = await profiles().update(patientId, {
    cookSaute: answers.saute,
    cookRawProtein: answers.rawProtein,
    cookSauce: answers.sauce,
    kitchenEquipment: [...new Set(equipment)],
    cuisinePreferences: [...new Set(cuisines)],
  });
  return ok(entryOf(updated ?? file));
};

/** What the file holds. The patient, the practitioner and REMI read it. */
export const getPatientCookingProfile = byPatient(
  "read",
  unscopedGetPatientCookingProfile,
  noSuchPatient,
);

/** The one read of recipe generation: the defaults are already applied. */
export const getPatientCookingProfileForGeneration = async (
  actor: Actor,
  patientId: Id,
): Promise<Result<ResolvedCookingProfile>> => {
  const entry = await getPatientCookingProfile(actor, patientId);
  return entry.ok ? ok(resolveCookingProfile(entry.data)) : entry;
};

const scopedSetPatientCookingProfile = byPatient(
  "write",
  unscopedSetPatientCookingProfile,
  noSuchPatient,
);

/**
 * Only the patient changes their cooking profile. An operator and REMI are
 * refused as a missing file.
 */
export const setPatientCookingProfile = async (
  actor: Actor,
  patientId: Id,
  input: unknown,
): Promise<Result<CookingProfileEntry>> =>
  actor.kind === "patient"
    ? scopedSetPatientCookingProfile(actor, patientId, input)
    : noSuchPatient();
