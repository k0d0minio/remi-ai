"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import {
  confirmPatientMeal,
  isSessionReadError,
  issueMealRetryTicket,
  patientActor,
  planPatientMeal,
  readPatientMeal,
  suggestAnotherMeal,
  suggestPlannedMeal,
  type PatientAccount,
} from "@remi/services/server";
import {
  checkPlannedMealText,
  isLocale,
  localePath,
  type Locale,
  type MealSuggestion,
} from "@remi/services/shared";
import { aiReady } from "@/lib/ai";
import { CARE_CONSENT_PATH } from "@/lib/patient-auth/paths";
import {
  careConsentHeld,
  patientLanding,
  requirePatient,
} from "@/lib/patient-auth/session";
import type {
  AnotherSuggestionState,
  ConfirmMealState,
  PlanMealError,
  PlanMealState,
} from "./state";

/**
 * The home page's save of a typed meal (stories 28 and 31). A public endpoint:
 * the text and the locale are caller input, and the patient's id comes from
 * the session, never from the page. The typed text is patient data: no line of
 * this file logs it.
 *
 * REMI's answer follows the save (REM-102). The meal is recorded first: a
 * failed answer never removes it.
 *
 * Since REM-234, REMI reads the meal first and the page shows « J'ai compris :
 * … ». The suggestion comes after « C'est bien ça » (`confirmMealAction`).
 * When the model gives no reading, the page shows the alerts of the gate on
 * the text and no answer, as before: the gate needs no model.
 */

const failed = (error: PlanMealError): PlanMealState => ({
  status: "error",
  error,
});

/**
 * The patient of the session, or `null` when the session read failed. The
 * form then says that the service is not available, and the patient keeps
 * their session. With no session, `requirePatient` sends the
 * visitor to the sign-in page, as before: that redirect passes through here.
 */
const patientOrUnavailable = async (
  locale: Locale,
): Promise<PatientAccount | null> => {
  try {
    return await requirePatient(locale);
  } catch (cause) {
    if (isSessionReadError(cause)) {
      return null;
    }
    throw cause;
  }
};

/**
 * The journal of REMI is written after the answer (REM-212). `after()` keeps
 * the function alive until the write ends, and the patient does not wait for it.
 */
const keepJournalAlive = (journal: Promise<void>) => {
  try {
    after(journal);
  } catch {
    // Outside a request: the write goes on with nobody waiting for it.
  }
};

/**
 * REMI's answer, or null. With no key, `aiReady()` registers no adapter and
 * the service answers `unavailable`, with the alerts of the gate.
 */
const suggestionFor = async (
  patientId: string,
  meal: string,
): Promise<MealSuggestion | null> => {
  try {
    aiReady();
    const suggested = await suggestPlannedMeal(
      patientActor(patientId),
      patientId,
      meal,
      undefined,
      { keepAlive: keepJournalAlive },
    );
    if (suggested.ok) {
      return suggested.data;
    }
    console.error("[meals] no suggestion", { error: suggested.error });
  } catch (error) {
    // The name only: a message can quote the meal.
    console.error("[meals] the suggestion failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
  }
  return null;
};

/**
 * REMI's reading of the saved meal (REM-234), or null when it failed. The text
 * comes from the meal's row: the service reads it.
 */
const readingFor = async (patientId: string, mealId: string) => {
  try {
    aiReady();
    const read = await readPatientMeal(
      patientActor(patientId),
      patientId,
      mealId,
      { keepAlive: keepJournalAlive },
    );
    if (read.ok) {
      return read.data.status === "unavailable" ? null : read.data;
    }
    console.error("[meals] no reading", { error: read.error });
  } catch (error) {
    // The name only: a message can quote the meal.
    console.error("[meals] the reading failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
  }
  return null;
};

export const planMealAction = async (
  _previous: PlanMealState,
  formData: FormData,
): Promise<PlanMealState> => {
  const locale = formData.get("locale");
  if (typeof locale !== "string" || !isLocale(locale)) {
    return failed("unavailable");
  }
  const account = await patientOrUnavailable(locale);
  if (!account) {
    return failed("unavailable");
  }
  // The layout stops a patient before activation. An action is reachable
  // without the layout, so it checks again (story 31, criterion 7).
  if ((await patientLanding(account)) !== "home") {
    return failed("unavailable");
  }
  // No meal and no suggestion without the care consent (REM-43). The patient
  // goes to the screen that says what stops and how to give it again.
  if (!(await careConsentHeld(account))) {
    redirect(localePath(locale, CARE_CONSENT_PATH));
  }

  const checked = checkPlannedMealText(formData.get("meal"));
  if (!checked.ok) {
    return failed(checked.error);
  }

  const patientId = account.patientProfileId;
  const result = await planPatientMeal(
    patientActor(patientId),
    patientId,
    checked.text,
  );
  if (!result.ok) {
    if (result.error === "rate_limited") {
      return failed("daily_limit");
    }
    console.error("[meals] the meal was not saved", { error: result.error });
    return failed("unavailable");
  }

  const meal = { id: result.data.id, description: result.data.description };
  const reading = await readingFor(patientId, result.data.id);
  if (reading?.status === "understood") {
    return { status: "understood", meal, items: reading.items };
  }
  if (reading?.status === "unclear") {
    return { status: "unclear", meal };
  }
  // No reading: the gate reads the text, and the page says that REMI has no
  // answer. The alerts need no model (D-30).
  const suggestion = await suggestionFor(patientId, result.data.description);
  return {
    status: "saved",
    meal,
    suggestion,
    retry: suggestion ? issueMealRetryTicket(result.data, suggestion) : null,
  };
};

/**
 * « C'est bien ça » (REM-234, `saisie/05-relire`). A public endpoint: the meal
 * id and the answer are caller input. The service reads the meal and its
 * reading from the rows of the patient of the session, and refuses an answer
 * that the page did not offer.
 */
export const confirmMealAction = async (
  locale: unknown,
  mealId: unknown,
  answer: unknown,
): Promise<ConfirmMealState> => {
  if (typeof locale !== "string" || !isLocale(locale) || typeof mealId !== "string") {
    return { status: "error" };
  }
  const account = await patientOrUnavailable(locale);
  if (!account || (await patientLanding(account)) !== "home") {
    return { status: "error" };
  }
  // No suggestion without the care consent (REM-43). The next page of the
  // space sends the patient to the consent screen.
  if (!(await careConsentHeld(account))) {
    return { status: "error" };
  }
  const patientId = account.patientProfileId;
  try {
    aiReady();
    const confirmed = await confirmPatientMeal(
      patientActor(patientId),
      patientId,
      mealId,
      answer,
      undefined,
      { keepAlive: keepJournalAlive },
    );
    if (confirmed.ok) {
      const { entry, suggestion } = confirmed.data;
      return {
        status: "saved",
        suggestion,
        retry: issueMealRetryTicket(entry, suggestion),
      };
    }
    // The code only: a message can quote the meal.
    console.error("[meals] the meal was not confirmed", {
      error: confirmed.error,
    });
  } catch (error) {
    console.error("[meals] the confirmation failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
  }
  return { status: "error" };
};

/**
 * « Une autre suggestion », after « Pas pour moi » (REM-103, story 28). A
 * public endpoint: the ticket is caller input, and the service checks its
 * signature, its patient and its one use. The patient's id comes from the
 * session. A hidden button is not the limit: the service refuses a ticket
 * that was used.
 *
 * The answer of the patient is not recorded: no table and no column holds it.
 */
export const anotherSuggestionAction = async (
  locale: unknown,
  ticket: unknown,
): Promise<AnotherSuggestionState> => {
  if (typeof locale !== "string" || !isLocale(locale)) {
    return { status: "none" };
  }
  const account = await patientOrUnavailable(locale);
  if (!account || (await patientLanding(account)) !== "home") {
    return { status: "none" };
  }
  // No suggestion without the care consent (REM-43). The page calls this
  // action from a handler, so it answers and sends no redirect. The next
  // page of the space sends the patient to the consent screen.
  if (!(await careConsentHeld(account))) {
    return { status: "none" };
  }
  const patientId = account.patientProfileId;
  try {
    aiReady();
    const suggested = await suggestAnotherMeal(
      patientActor(patientId),
      patientId,
      ticket,
      undefined,
      { keepAlive: keepJournalAlive },
    );
    if (suggested.ok) {
      return { status: "answered", suggestion: suggested.data };
    }
    // The code only: a ticket holds a food name.
    console.error("[meals] no second suggestion", { error: suggested.error });
  } catch (error) {
    console.error("[meals] the second suggestion failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
  }
  return { status: "none" };
};
