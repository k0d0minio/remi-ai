import type { ItemAnswer, UnderstoodItem } from "@remi/agent";

/**
 * The reading of a meal, as the home page shows it — REM-234, the flow
 * `saisie`. Types only: the page and the server share them.
 *
 * - `understood`: the page shows « J'ai compris : … » and the patient
 *   confirms or corrects it. An item with `food: null` is unknown.
 * - `unclear`: the text describes no food.
 * - `unavailable`: the model gave no reading.
 * In both last cases the page asks the patient to write the meal again.
 */
export type MealReadingResult =
  | { status: "understood"; items: UnderstoodItem[] }
  | { status: "unclear" }
  | { status: "unavailable" };

export type { ItemAnswer as MealItemAnswer, UnderstoodItem as MealUnderstoodItem };
