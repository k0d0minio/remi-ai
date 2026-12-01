import type { NormalizedItem, UnderstoodItem } from "@remi/agent";

import type { Entity, Id } from "../../types";

/**
 * The reading of a meal that the patient typed — REM-234, the flow `saisie`.
 * One row for each meal of the patient's home page: the meal as REMI
 * understood it (`saisie/04-verifier`), and the meal that the patient
 * confirmed (`saisie/05-relire`).
 *
 * The items hold the words of the patient, as the meal's own row does. The
 * row goes with the meal and with the file of the patient (cascade).
 */
export type MealReading = Entity & {
  mealId: Id;
  patientId: Id;
  /** The meal as REMI understood it, with the alternatives of each item. */
  items: UnderstoodItem[];
  /** The meal that the patient confirmed. Null before the confirmation. */
  confirmed: NormalizedItem[] | null;
  confirmedAt: Date | null;
};

/**
 * One word that REMI could not link to a food of its base — REM-234, Q1. The
 * operator reads the list in the console and adds a word to the lexicon by a
 * ticket. No column names a patient or a meal: the word, two dates and a count.
 */
export type UnknownFoodTerm = Entity & {
  /** The word, in lower case, with no accent and no plural mark. */
  term: string;
  /** The word as a patient first wrote it. */
  example: string;
  count: number;
  firstSeenAt: Date;
  lastSeenAt: Date;
};
