"use server";

import {
  getPatientWaitingView,
  patientActor,
  recordConsent,
} from "@remi/services/server";
import { consentTextLocales } from "@remi/services/shared";
import type {
  GeneticConsentDecision,
  GeneticConsentResult,
  SaveResult,
} from "@remi/practice/questionnaire/state";
import {
  allergenAnswerOf,
  answerInput,
  dietInput,
  isAllergenKind,
  patientAuditActor,
  settleQuestionnaire,
  writeQuestionnaireAllergens,
  writeQuestionnaireAnswer,
  writeQuestionnaireDiet,
  type QuestionnaireWriter,
} from "@remi/practice/questionnaire/writes";
import { currentPatient } from "@/lib/patient-auth/session";

/**
 * The patient's questionnaire saves (story 4, `questionnaire-flow`). Each one
 * is a public endpoint: the field, the value and the list are caller input,
 * and the patient's id comes from the session, never from the page. The rules
 * of each answer live once, in `@remi/practice/questionnaire/writes`: the
 * practitioner's questionnaire writes through them too (REM-218).
 */

const signedOut: SaveResult = { ok: false, error: "signed_out" };
const invalid: SaveResult = { ok: false, error: "invalid" };

/** The writer of the signed-in patient, or null without a session. */
const patientWriter = async (): Promise<QuestionnaireWriter | null> => {
  const account = await currentPatient();
  if (!account) {
    return null;
  }
  const patientId = account.patientProfileId;
  const actor = patientActor(patientId);
  return {
    actor,
    patientId,
    auditActor: await patientAuditActor(actor, patientId),
  };
};

/** Saves one answer of the questionnaire. `""` clears it. */
export const saveAnswerAction = async (
  field: string,
  value: string,
): Promise<SaveResult> => {
  const input = answerInput(field, value);
  if (!input) {
    return invalid;
  }
  const writer = await patientWriter();
  return writer
    ? writeQuestionnaireAnswer(writer, input.field, input.value)
    : signedOut;
};

/**
 * Saves the diet and its note in one write (REM-162). The page calls this
 * only after the patient chose or confirmed a diet: the proposed choice is
 * never sent on its own.
 */
export const saveDietAction = async (
  diet: string,
  note: string,
): Promise<SaveResult> => {
  const input = dietInput(diet, note);
  if (!input.ok) {
    return { ok: false, error: input.error };
  }
  const writer = await patientWriter();
  return writer
    ? writeQuestionnaireDiet(writer, input.diet, input.dietNote)
    : signedOut;
};

/**
 * The end screen's check (REM-168): reads the file again after the last save.
 * It writes no answer. The file moves to « Prêt pour consultation » only when
 * nothing mandatory is missing (`markReadyWhenComplete`), and the screen shows
 * the answer of this read, never its own count.
 */
export const checkCompletionAction = async (): Promise<SaveResult> => {
  const writer = await patientWriter();
  return writer ? settleQuestionnaire(writer) : signedOut;
};

/**
 * The consultation day that the end screen shows (REM-168), as `YYYY-MM-DD`.
 * Read after the last saves, so it is the day the patient typed last. Null:
 * no day is set, or the read failed. The screen then shows no day.
 */
export const consultationDayAction = async (): Promise<string | null> => {
  const account = await currentPatient();
  if (!account) {
    return null;
  }
  const patientId = account.patientProfileId;
  const view = await getPatientWaitingView(patientActor(patientId), patientId);
  return view.ok ? view.data.appointmentDate : null;
};

/**
 * Saves the patient's whole answer to one list: no answer, « Aucune … connue »,
 * or the boxes they checked.
 */
export const saveAllergensAction = async (
  kind: string,
  answer: unknown,
): Promise<SaveResult> => {
  const parsed = allergenAnswerOf(answer);
  if (!isAllergenKind(kind) || !parsed) {
    return invalid;
  }
  const writer = await patientWriter();
  return writer
    ? writeQuestionnaireAllergens(writer, kind, parsed)
    : signedOut;
};

const shortText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;

/**
 * The patient's decision on the genetic consent screen (story 4,
 * `genotype-section`). The page names the text it showed: the version and the
 * language. `recordConsent` checks the pair against the text files and writes
 * the row and its audit event. A refusal also empties the three genotype
 * fields. Only the patient records this consent, so the actor is the patient.
 */
export const decideGeneticConsentAction = async (
  decision: unknown,
  version: unknown,
  locale: unknown,
): Promise<GeneticConsentResult> => {
  const chosen: GeneticConsentDecision | null =
    decision === "given" || decision === "refused" ? decision : null;
  const textLocale = consentTextLocales.find((known) => known === locale);
  if (!chosen || !textLocale || !shortText(version, 20)) {
    return { ok: false, error: "unavailable" };
  }
  const account = await currentPatient();
  if (!account) {
    return { ok: false, error: "signed_out" };
  }
  const patientId = account.patientProfileId;
  const actor = await patientAuditActor(patientActor(patientId), patientId);
  if (!actor) {
    return { ok: false, error: "unavailable" };
  }
  const recorded = await recordConsent(patientActor(patientId), {
    patientId,
    key: "genetic",
    version,
    locale: textLocale,
    decision: chosen,
    actor,
  });
  return recorded.ok
    ? { ok: true, decision: chosen }
    : { ok: false, error: "unavailable" };
};
