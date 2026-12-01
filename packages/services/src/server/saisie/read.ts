/**
 * The reading of a meal that the patient typed — REM-234, the flow `saisie`
 * of `@remi/agent`, design §5.2.
 *
 * `readMealText` has no database call for its data: the unit tests give it the
 * base, a fake provider and a fake list of unknown words. `readPatientMeal`
 * loads the data, runs it, and stores the result with the meal.
 *
 * A run has four steps, each with a contract and a row in the journal when the
 * run has one:
 * 1. `saisie/01-extraire`: the model lists the foods of the text, with the
 *    words of the patient. Text only: no image reaches the model.
 * 2. `saisie/02-relier`: the code links each item to the base, or gives its
 *    candidates, or marks it unknown (`link.ts`).
 * 3. `saisie/03-choisir`: the model picks one candidate for each ambiguous
 *    item, by reference. No call when no item is ambiguous.
 * 4. `saisie/04-verifier`: the code checks each choice against the list, and
 *    adds each unknown word to the list of the operator (`verify.ts`).
 * The step `saisie/05-relire` is the patient's: `server/meals/suggest.ts` runs
 * it with the suggestion, after « C'est bien ça ».
 *
 * No row of the journal and no log line holds the text, a word of the patient
 * or a reply of the model: counts and statuses only.
 */

import {
  choice,
  extraction,
  linking,
  verification,
  type ChoiceReply,
} from "@remi/agent";

import { lexiconFoods } from "../../ai/compatibility";
import type { Actor } from "../../db/models/actor";
import { listConfirmedCookableFoods } from "../../db/services/food-records";
import { saveMealReading } from "../../db/services/meal-readings";
import { getMealEntry } from "../../db/services/meal-entries";
import { careConsentInForce } from "../../db/services/patient-consents";
import {
  recordUnknownFoodTerms,
  type UnknownTermEntry,
} from "../../db/services/unknown-food-terms";
import type { MealReadingResult } from "../../shared/meal-understanding";
import { err, ok, type Result } from "../../shared/result";
import type { Id } from "../../types";
import { startFlow, stepModel } from "../agent/runner";
import { linkItems, linkSummary, type FoodBase } from "./link";
import { choiceInputs, verifyChoices, verifySummary } from "./verify";

/** The two model calls of a reading share this budget (story 28: 15 s in all). */
export const MEAL_READING_TIMEOUT_MS = 8_000;

export type ReadMealInput = {
  /** The meal, as the patient typed it. */
  text: string;
  base: FoodBase;
  /** Adds the unknown words to the list of the operator. */
  queue: (terms: readonly UnknownTermEntry[]) => Promise<void>;
  /** The model of the role of the two model steps. Unset: the code default. */
  model?: string;
  timeoutMs?: number;
  /** Set: the run writes its journal for this patient. */
  journal?: { patientId: Id };
  /** Gets the promise of the write of the journal (`after()` of Next.js). */
  keepAlive?: (journal: Promise<void>) => void;
};

const within = async <T>(work: Promise<T>, ms: number): Promise<T | null> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), Math.max(ms, 0));
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
};

/** The base of the links: the lexicon of the gate and the confirmed foods. */
export const loadFoodBase = async (): Promise<FoodBase> => ({
  lexicon: lexiconFoods(),
  records: (await listConfirmedCookableFoods()).map((entry) => ({
    code: entry.food.code,
    name: entry.food.nameFr,
  })),
});

/** The reading of a text. It never throws for a failed generation. */
export const readMealText = async (
  input: ReadMealInput,
): Promise<MealReadingResult> => {
  const started = Date.now();
  const budget = input.timeoutMs ?? MEAL_READING_TIMEOUT_MS;
  const left = () => budget - (Date.now() - started);
  const model = input.model === undefined ? {} : { model: input.model };

  const flow = startFlow("saisie", {
    ...(input.journal
      ? {
          journal: {
            patientId: input.journal.patientId,
            protocolVersionId: null,
            trigger: "patient" as const,
            versions: { protocol: null, resolvedProtocolSchema: null },
          },
        }
      : {}),
  });

  const finish = (result: MealReadingResult, status: "done" | "failed") => {
    const journaled = flow.finish(status);
    input.keepAlive?.(journaled);
    // Statuses and counts only: no text, no word of the patient.
    console.info(
      JSON.stringify({
        event: "meal.reading",
        status: result.status,
        items: result.status === "understood" ? result.items.length : 0,
        unknown:
          result.status === "understood"
            ? result.items.filter((item) => item.food === null).length
            : 0,
      }),
    );
    return result;
  };

  // Step 1: the model lists the foods.
  const extracted = await within(
    flow.run(
      extraction,
      { text: input.text },
      {
        ...model,
        keep: (reply) => ({ understood: reply.understood, items: reply.items.length }),
      },
    ),
    left(),
  );
  if (extracted === null || !extracted.ok) {
    return finish({ status: "unavailable" }, "failed");
  }
  if (!extracted.data.understood || extracted.data.items.length === 0) {
    return finish({ status: "unclear" }, "done");
  }

  // Step 2: each item to the base, in code.
  const linked = await flow.runCode(
    linking,
    { extraction: extracted.data, text: input.text },
    () => {
      const result = linkItems(extracted.data.items, input.text, input.base);
      return { ...result, kept: linkSummary(result.output) };
    },
  );
  if (linked.items.length === 0) {
    return finish({ status: "unclear" }, "done");
  }

  // Step 3: the model picks a candidate for each ambiguous item.
  const asked = choiceInputs(linked.items);
  let reply: ChoiceReply | null = null;
  if (asked.items.length > 0) {
    const chosen = await within(
      flow.run(choice, asked, {
        ...model,
        keep: (value) => ({ choices: value.choices.length }),
      }),
      left(),
    );
    reply = chosen !== null && chosen.ok ? chosen.data : null;
  }

  // Step 4: the choices, checked in code. An unknown word goes to the list.
  const verified = await flow.runCode(
    verification,
    { linked: linked.items, choices: reply },
    async () => {
      const result = await verifyChoices(linked.items, reply, input.queue);
      return { ...result, kept: verifySummary(result.output) };
    },
  );

  return finish({ status: "understood", items: verified.items }, "done");
};

/**
 * Reads the meal that the patient saved, and stores the reading with it. The
 * text comes from the meal's row, never from the page.
 */
export const readPatientMeal = async (
  actor: Actor,
  patientId: Id,
  mealId: Id,
  options: Pick<ReadMealInput, "keepAlive"> = {},
): Promise<Result<MealReadingResult>> => {
  // Before any other read: a withdrawal stops REMI at once (REM-43).
  if (!(await careConsentInForce(actor, patientId))) {
    return err("not_permitted", "the care consent is not in force");
  }
  const meal = await getMealEntry(actor, mealId);
  if (!meal.ok || meal.data.patientId !== patientId) {
    return err("not_found", "no such meal entry");
  }
  const [base, model] = await Promise.all([
    loadFoodBase(),
    stepModel(extraction),
  ]);
  const result = await readMealText({
    text: meal.data.description,
    base,
    queue: (terms) => recordUnknownFoodTerms(terms),
    model,
    journal: { patientId },
    ...options,
  });
  if (result.status !== "understood") {
    return ok(result);
  }
  const saved = await saveMealReading(actor, patientId, mealId, result.items);
  return saved.ok ? ok(result) : saved;
};
