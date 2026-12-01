import type { UnderstoodItem } from "@remi/agent";
import { beforeAll, describe, expect, it } from "vitest";

import { getDatabase, registerDatabase } from "../../client";
import type { MealEntry } from "../../models/meal-entry";
import { createMemoryDatabase } from "../../test-helpers";
import { systemActor } from "../access";
import { confirmMealReading, getMealReading, saveMealReading } from "./index";

const PATIENT = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

const items: UnderstoodItem[] = [
  {
    ref: "I1",
    written: "pain",
    quantity: null,
    dish: false,
    food: { id: "lex:pain", name: "pain" },
    alternatives: [],
  },
];

let mealId = "";

beforeAll(async () => {
  registerDatabase(createMemoryDatabase());
  const meal = await getDatabase()
    .collection<MealEntry>("patient_meal_entries")
    .insert({
      patientId: PATIENT,
      eatenOn: "2026-12-01",
      slot: null,
      description: "pain",
      patientComment: "",
      feedback: "",
      feedbackWrittenAt: null,
      learning: "",
      archivedAt: null,
      writtenBy: "patient",
      intent: "planned",
    });
  mealId = meal.id;
});

describe("the reading of a meal (REM-234)", () => {
  it("stores the reading, then the confirmation", async () => {
    expect((await saveMealReading(systemActor, PATIENT, mealId, items)).ok).toBe(
      true,
    );
    const confirmed = await confirmMealReading(systemActor, PATIENT, mealId, [
      { written: "pain", quantity: null, dish: false, food: items[0]?.food ?? null },
    ]);

    expect(confirmed.ok && confirmed.data.confirmed).toHaveLength(1);
    expect(confirmed.ok && confirmed.data.confirmedAt).toBeInstanceOf(Date);
  });

  it("replaces the reading of the same meal, and drops its confirmation", async () => {
    await saveMealReading(systemActor, PATIENT, mealId, items);
    const reading = await getMealReading(systemActor, PATIENT, mealId);

    expect(reading.ok && reading.data.confirmed).toBeNull();
  });

  it("answers as a missing meal for another patient", async () => {
    expect((await saveMealReading(systemActor, OTHER, mealId, items)).ok).toBe(
      false,
    );
    expect((await getMealReading(systemActor, OTHER, mealId)).ok).toBe(false);
  });
});
