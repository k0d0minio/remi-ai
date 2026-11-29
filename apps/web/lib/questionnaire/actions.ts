"use server";

import {
  getPatient,
  getPatientWaitingView,
  markReadyWhenComplete,
  missingQuestionnaireFields,
  recordConsent,
  savePatientProfileAnswers,
  savePatientQuestionnaire,
  setPatientAllergens,
  validateSignup,
  type AllergenAnswer,
  type AllergenSelection,
  type ProfileAnswerInput,
  type QuestionnaireInput,
  patientActor,
} from "@remi/services/server";
import {
  allergenKinds,
  consentTextLocales,
  diets,
  heightCmRange,
  isCalendarDay,
  todayAtPractice,
  weightKgRange,
  type Result,
} from "@remi/services/shared";
import { currentPatient } from "@/lib/patient-auth/session";
import {
  answerFields,
  type AnswerField,
  type GeneticConsentDecision,
  type GeneticConsentResult,
  type SaveError,
  type SaveResult,
} from "./state";

/**
 * The questionnaire's saves (story 4, `questionnaire-flow`). Each one is a
 * public endpoint: the field, the value and the list are caller input, and the
 * patient's id comes from the session, never from the page. After each write
 * the file moves to « Prêt pour consultation » when nothing mandatory is
 * missing (`markReadyWhenComplete`).
 */

const failed = (error: SaveError): SaveResult => ({ ok: false, error });

/**
 * Null when the service wrote, the failure otherwise. A refusal for want of a
 * consent reads as `consent` (the care consent) unless the caller names the
 * genetic one.
 */
const fromService = (
  result: Result<unknown>,
  refusal: "consent" | "genetic_consent" = "consent",
): SaveResult | null => {
  if (result.ok) {
    return null;
  }
  if (result.error === "not_permitted") {
    return failed(refusal);
  }
  return failed(result.error === "invalid_input" ? "invalid" : "unavailable");
};

/** Story 4: taille in `heightCmRange`, whole centimetres (the column is an integer). */
const heightOf = (value: string): number | null | SaveError => {
  if (value === "") {
    return null;
  }
  if (!/^\d{3}$/.test(value)) {
    return "height_range";
  }
  const cm = Number(value);
  return cm >= heightCmRange.min && cm <= heightCmRange.max
    ? cm
    : "height_range";
};

/** Story 4: poids in `weightKgRange`, one decimal, with a comma or a point. */
const weightOf = (value: string): number | null | SaveError => {
  if (value === "") {
    return null;
  }
  if (!/^\d{2,3}([.,]\d)?$/.test(value)) {
    return "weight_range";
  }
  const kg = Number(value.replace(",", "."));
  return kg >= weightKgRange.min && kg <= weightKgRange.max
    ? kg
    : "weight_range";
};

const genotypeFields = ["apoe", "dio2", "amy1a"] as const;

const isGenotypeField = (
  field: string,
): field is (typeof genotypeFields)[number] =>
  (genotypeFields as readonly string[]).includes(field);

/**
 * The patient as the audit trail names them: the pseudonym, never the name.
 * Null when the file cannot be read: the trail never blocks a save.
 */
const auditActorOf = async (patientId: string) => {
  const patient = await getPatient(patientActor(patientId), patientId);
  return patient.ok
    ? { kind: "patient" as const, id: patientId, name: patient.data.pseudonym }
    : null;
};

const identityFields = ["firstName", "lastName", "birthDate", "phone"] as const;

type IdentityField = (typeof identityFields)[number];

const isIdentityField = (field: string): field is IdentityField =>
  (identityFields as readonly string[]).includes(field);

/** Writes one answer. Null when it was written, the failure otherwise. */
const writeAnswer = async (
  patientId: string,
  field: AnswerField,
  value: string,
): Promise<SaveResult | null> => {
  if (isIdentityField(field)) {
    // The sign-up's own rules, so an identity reads the same wherever typed.
    const checked = validateSignup({ [field]: value });
    const code = checked.ok ? undefined : checked.fields[field];
    if (code) {
      if (code === "required" || code === "minor") {
        return failed(code);
      }
      return failed(field === "phone" ? "phone" : "invalid");
    }
    return fromService(
      await savePatientProfileAnswers(patientActor(patientId), patientId, {
        [field]: value,
      } as ProfileAnswerInput),
    );
  }
  if (field === "heightCm") {
    const heightCm = heightOf(value);
    return typeof heightCm === "string"
      ? failed(heightCm)
      : fromService(
          await savePatientProfileAnswers(patientActor(patientId), patientId, {
            heightCm,
          }),
        );
  }
  if (field === "weightKg" || field === "desiredWeightKg") {
    const kg = weightOf(value);
    if (typeof kg === "string") {
      return failed(kg);
    }
    return fromService(
      field === "weightKg"
        ? await savePatientProfileAnswers(patientActor(patientId), patientId, {
            weightKg: kg,
          })
        : await savePatientQuestionnaire(patientActor(patientId), patientId, {
            desiredWeightKg: kg,
          }),
    );
  }
  if (field === "medications" || field === "supplements") {
    return fromService(
      await savePatientProfileAnswers(patientActor(patientId), patientId, {
        [field]: value,
      } as ProfileAnswerInput),
    );
  }
  // The service's floor takes `2026-02-31`. A day that no calendar has is
  // refused here (REM-159). Today and a later day are valid answers. A day
  // before today is refused. An empty field clears the date: the questionnaire
  // then counts it as missing at its end.
  if (field === "consultationDate" && value !== "") {
    if (!isCalendarDay(value)) {
      return failed("invalid");
    }
    if (value < todayAtPractice()) {
      return failed("before_today");
    }
  }
  const input = { [field]: value } as QuestionnaireInput;
  // The service writes the audit events of this save (a genotype change, the
  // consultation date) in the patient's name.
  return fromService(
    await savePatientQuestionnaire(
      patientActor(patientId),
      patientId,
      input,
      await auditActorOf(patientId),
    ),
    isGenotypeField(field) ? "genetic_consent" : "consent",
  );
};

/** The file's status and the missing fields after a write. */
const settle = async (patientId: string): Promise<SaveResult> => {
  const patient = await getPatient(patientActor(patientId), patientId);
  if (!patient.ok) {
    return failed("unavailable");
  }
  const status = await markReadyWhenComplete(
    patientActor(patientId),
    patientId,
    {
      kind: "patient",
      id: patientId,
      name: patient.data.pseudonym,
    },
  );
  // The patient's view: a consultation date before today is missing.
  const missing = await missingQuestionnaireFields(
    patientActor(patientId),
    patientId,
    { today: todayAtPractice() },
  );
  if (!status.ok || !missing.ok) {
    return failed("unavailable");
  }
  return { ok: true, status: status.data, missing: missing.data };
};

const isAnswerField = (field: unknown): field is AnswerField =>
  typeof field === "string" &&
  (answerFields as readonly string[]).includes(field);

/** Saves one answer of the questionnaire. `""` clears it. */
export const saveAnswerAction = async (
  field: string,
  value: string,
): Promise<SaveResult> => {
  if (
    !isAnswerField(field) ||
    typeof value !== "string" ||
    value.length > 5_000
  ) {
    return failed("invalid");
  }
  const account = await currentPatient();
  if (!account) {
    return failed("signed_out");
  }
  const patientId = account.patientProfileId;
  const refused = await writeAnswer(patientId, field, value.trim());
  return refused ?? settle(patientId);
};

const isDiet = (value: unknown): value is (typeof diets)[number] =>
  typeof value === "string" && (diets as readonly string[]).includes(value);

/**
 * Saves the diet and its note in one write (REM-162). « Autre » is refused
 * with no note: the patient must say which diet. A diet other than « Autre »
 * drops the note that described « Autre ». The page calls this only after the
 * patient chose or confirmed a diet: the proposed choice is never sent on its
 * own.
 */
export const saveDietAction = async (
  diet: string,
  note: string,
): Promise<SaveResult> => {
  if (!isDiet(diet) || typeof note !== "string" || note.length > 500) {
    return failed("invalid");
  }
  const dietNote = diet === "other" ? note.trim() : null;
  if (dietNote === "") {
    return failed("required");
  }
  const account = await currentPatient();
  if (!account) {
    return failed("signed_out");
  }
  const patientId = account.patientProfileId;
  const refused = fromService(
    await savePatientQuestionnaire(
      patientActor(patientId),
      patientId,
      { diet, dietNote },
      await auditActorOf(patientId),
    ),
  );
  return refused ?? settle(patientId);
};

/**
 * The end screen's check (REM-168): reads the file again after the last save.
 * It writes no answer. The file moves to « Prêt pour consultation » only when
 * nothing mandatory is missing (`markReadyWhenComplete`), and the screen shows
 * the answer of this read, never its own count.
 */
export const checkCompletionAction = async (): Promise<SaveResult> => {
  const account = await currentPatient();
  if (!account) {
    return failed("signed_out");
  }
  return settle(account.patientProfileId);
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

const isKind = (kind: unknown): kind is (typeof allergenKinds)[number] =>
  typeof kind === "string" &&
  (allergenKinds as readonly string[]).includes(kind);

const shortText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;

/**
 * Rebuilds the answer from caller input, keeping only the shape the service
 * takes. The service checks every key against its lists.
 */
const allergenAnswerOf = (answer: unknown): AllergenAnswer | null => {
  if (typeof answer !== "object" || answer === null) {
    return null;
  }
  const { state, items } = answer as { state?: unknown; items?: unknown };
  if (state === "unanswered" || state === "none_known") {
    return { state };
  }
  if (state !== "declared" || !Array.isArray(items) || items.length > 100) {
    return null;
  }
  const selections: AllergenSelection[] = [];
  for (const item of items as unknown[]) {
    const { key, subKey, otherText } = (item ?? {}) as Record<string, unknown>;
    if (
      !shortText(key, 40) ||
      !(subKey === null || shortText(subKey, 40)) ||
      !(otherText === null || shortText(otherText, 2_000))
    ) {
      return null;
    }
    selections.push({ key, subKey, otherText });
  }
  return { state, items: selections };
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
  if (!isKind(kind) || !parsed) {
    return failed("invalid");
  }
  const account = await currentPatient();
  if (!account) {
    return failed("signed_out");
  }
  const patientId = account.patientProfileId;
  const refused = fromService(
    await setPatientAllergens(patientActor(patientId), patientId, kind, parsed),
  );
  return refused ?? settle(patientId);
};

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
  const actor = await auditActorOf(patientId);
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
