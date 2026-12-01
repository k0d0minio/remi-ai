import type { NormalizedItem, UnderstoodItem } from "@remi/agent";
import { z } from "zod";

import { err, ok, type Result } from "../../../shared/result";
import type { Id } from "../../../types";
import { getDatabase } from "../../client";
import type { MealEntry } from "../../models/meal-entry";
import type { MealReading } from "../../models/meal-reading";
import { byPatient, noSuchPatient } from "../access";

/**
 * The reading of a meal that the patient typed — REM-234, the flow `saisie`.
 * One row for each meal: the meal as REMI understood it, then the meal that
 * the patient confirmed. The suggestion reads only a confirmed reading.
 *
 * Each service takes the actor first (`db/services/access`). A meal that is
 * not the patient's own entry answers as a missing one.
 */

const readings = () =>
  getDatabase().collection<MealReading>("patient_meal_readings");

const meals = () =>
  getDatabase().collection<MealEntry>("patient_meal_entries");

const uuidSchema = z.uuid();

const NO_MEAL = () => err("not_found", "no such meal entry");

/** The patient's own meal of the home page, or null. */
const ownMeal = async (patientId: Id, mealId: Id) => {
  if (!uuidSchema.safeParse(mealId).success) {
    return null;
  }
  const meal = await meals().findById(mealId);
  return meal &&
    meal.patientId === patientId &&
    meal.writtenBy === "patient" &&
    meal.archivedAt === null
    ? meal
    : null;
};

const readingOf = async (mealId: Id) =>
  (await readings().findMany({ mealId }, { limit: 1 })).items[0] ?? null;

/**
 * Stores the meal as REMI understood it. A new reading of the same meal
 * replaces the old one, and the confirmation goes with it.
 */
const unscopedSaveMealReading = async (
  patientId: Id,
  mealId: Id,
  items: UnderstoodItem[],
): Promise<Result<MealReading>> => {
  if (!(await ownMeal(patientId, mealId))) {
    return NO_MEAL();
  }
  const existing = await readingOf(mealId);
  if (existing) {
    const updated = await readings().update(existing.id, {
      items,
      confirmed: null,
      confirmedAt: null,
    });
    return updated ? ok(updated) : NO_MEAL();
  }
  return ok(
    await readings().insert({
      mealId,
      patientId,
      items,
      confirmed: null,
      confirmedAt: null,
    }),
  );
};

const unscopedGetMealReading = async (
  patientId: Id,
  mealId: Id,
): Promise<Result<MealReading>> => {
  if (!(await ownMeal(patientId, mealId))) {
    return NO_MEAL();
  }
  const reading = await readingOf(mealId);
  return reading ? ok(reading) : err("not_found", "no reading of this meal");
};

/** Stores the meal that the patient confirmed (`saisie/05-relire`). */
const unscopedConfirmMealReading = async (
  patientId: Id,
  mealId: Id,
  confirmed: NormalizedItem[],
  at: Date = new Date(),
): Promise<Result<MealReading>> => {
  const reading = await unscopedGetMealReading(patientId, mealId);
  if (!reading.ok) {
    return reading;
  }
  const updated = await readings().update(reading.data.id, {
    confirmed,
    confirmedAt: at,
  });
  return updated ? ok(updated) : NO_MEAL();
};

export const saveMealReading = byPatient(
  "write",
  unscopedSaveMealReading,
  noSuchPatient,
);
export const getMealReading = byPatient(
  "read",
  unscopedGetMealReading,
  noSuchPatient,
);
export const confirmMealReading = byPatient(
  "write",
  unscopedConfirmMealReading,
  noSuchPatient,
);
