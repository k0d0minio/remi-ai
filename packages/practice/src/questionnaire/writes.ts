import {
  getPatient,
  markReadyWhenComplete,
  missingQuestionnaireFields,
  savePatientProfileAnswers,
  savePatientQuestionnaire,
  setPatientAllergens,
  validateSignup,
  type Actor,
  type AllergenAnswer,
  type AllergenSelection,
  type AuditActor,
  type ProfileAnswerInput,
  type QuestionnaireInput,
} from "@remi/services/server";
import {
  allergenKinds,
  diets,
  heightCmRange,
  isCalendarDay,
  todayAtPractice,
  weightKgRange,
  type Result,
} from "@remi/services/shared";
import { answerFields, type AnswerField, type SaveError, type SaveResult } from "./state";

/**
 * The questionnaire's writes, one answer at a time (story 4). The patient's
 * actions (`apps/web`) and the practitioner's (`lib/patients`) call them, so
 * an answer follows the same rules wherever it is typed (REM-218). The caller
 * gives the writer: the actor the services check, the file, and the name the
 * audit trail records. The caller checks the session and the file first.
 * After each write the file moves to « Prêt pour consultation » when nothing
 * mandatory is missing (`markReadyWhenComplete`).
 */
export type QuestionnaireWriter = {
  actor: Actor;
  patientId: string;
  /** Who the audit trail names. Null when it cannot be read: the trail never blocks a save. */
  auditActor: AuditActor | null;
};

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

const identityFields = ["firstName", "lastName", "birthDate", "phone"] as const;

type IdentityField = (typeof identityFields)[number];

const isIdentityField = (field: string): field is IdentityField =>
  (identityFields as readonly string[]).includes(field);

/** Writes one answer. Null when it was written, the failure otherwise. */
const writeAnswer = async (
  { actor, patientId, auditActor }: QuestionnaireWriter,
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
      await savePatientProfileAnswers(actor, patientId, {
        [field]: value,
      } as ProfileAnswerInput),
    );
  }
  if (field === "heightCm") {
    const heightCm = heightOf(value);
    return typeof heightCm === "string"
      ? failed(heightCm)
      : fromService(
          await savePatientProfileAnswers(actor, patientId, { heightCm }),
        );
  }
  if (field === "weightKg" || field === "desiredWeightKg") {
    const kg = weightOf(value);
    if (typeof kg === "string") {
      return failed(kg);
    }
    return fromService(
      field === "weightKg"
        ? await savePatientProfileAnswers(actor, patientId, { weightKg: kg })
        : await savePatientQuestionnaire(actor, patientId, {
            desiredWeightKg: kg,
          }),
    );
  }
  if (field === "medications" || field === "supplements") {
    return fromService(
      await savePatientProfileAnswers(actor, patientId, {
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
  // consultation date) in the writer's name.
  return fromService(
    await savePatientQuestionnaire(actor, patientId, input, auditActor),
    isGenotypeField(field) ? "genetic_consent" : "consent",
  );
};

/** The file's status and the missing fields after a write. */
export const settleQuestionnaire = async ({
  actor,
  patientId,
  auditActor,
}: QuestionnaireWriter): Promise<SaveResult> => {
  const status = await markReadyWhenComplete(actor, patientId, auditActor);
  // A consultation date before today is missing.
  const missing = await missingQuestionnaireFields(actor, patientId, {
    today: todayAtPractice(),
  });
  if (!status.ok || !missing.ok) {
    return failed("unavailable");
  }
  return { ok: true, status: status.data, missing: missing.data };
};

const isAnswerField = (field: unknown): field is AnswerField =>
  typeof field === "string" &&
  (answerFields as readonly string[]).includes(field);

/** Checks the caller input of one answer. Null when it is not an answer. */
export const answerInput = (
  field: unknown,
  value: unknown,
): { field: AnswerField; value: string } | null =>
  isAnswerField(field) && typeof value === "string" && value.length <= 5_000
    ? { field, value: value.trim() }
    : null;

/** Saves one checked answer. `""` clears it. */
export const writeQuestionnaireAnswer = async (
  writer: QuestionnaireWriter,
  field: AnswerField,
  value: string,
): Promise<SaveResult> =>
  (await writeAnswer(writer, field, value)) ?? settleQuestionnaire(writer);

const isDiet = (value: unknown): value is (typeof diets)[number] =>
  typeof value === "string" && (diets as readonly string[]).includes(value);

/**
 * Checks the diet and its note (REM-162). « Autre » with no note is refused:
 * the reader must say which diet. A diet other than « Autre » drops the note
 * that described « Autre ».
 */
export const dietInput = (
  diet: unknown,
  note: unknown,
):
  | { ok: true; diet: (typeof diets)[number]; dietNote: string | null }
  | { ok: false; error: SaveError } => {
  if (!isDiet(diet) || typeof note !== "string" || note.length > 500) {
    return { ok: false, error: "invalid" };
  }
  const dietNote = diet === "other" ? note.trim() : null;
  if (dietNote === "") {
    return { ok: false, error: "required" };
  }
  return { ok: true, diet, dietNote };
};

/** Saves the diet and its note in one write. */
export const writeQuestionnaireDiet = async (
  writer: QuestionnaireWriter,
  diet: (typeof diets)[number],
  dietNote: string | null,
): Promise<SaveResult> =>
  fromService(
    await savePatientQuestionnaire(
      writer.actor,
      writer.patientId,
      { diet, dietNote },
      writer.auditActor,
    ),
  ) ?? settleQuestionnaire(writer);

export const isAllergenKind = (
  kind: unknown,
): kind is (typeof allergenKinds)[number] =>
  typeof kind === "string" &&
  (allergenKinds as readonly string[]).includes(kind);

const shortText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;

/**
 * Rebuilds the answer from caller input, keeping only the shape the service
 * takes. The service checks every key against its lists.
 */
export const allergenAnswerOf = (answer: unknown): AllergenAnswer | null => {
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
 * Saves the whole answer to one list: no answer, « Aucune … connue », or the
 * boxes checked.
 */
export const writeQuestionnaireAllergens = async (
  writer: QuestionnaireWriter,
  kind: (typeof allergenKinds)[number],
  answer: AllergenAnswer,
): Promise<SaveResult> =>
  fromService(
    await setPatientAllergens(writer.actor, writer.patientId, kind, answer),
  ) ?? settleQuestionnaire(writer);

/** The patient as the audit trail names them: the pseudonym, never the name. */
export const patientAuditActor = async (
  actor: Actor,
  patientId: string,
): Promise<AuditActor | null> => {
  const patient = await getPatient(actor, patientId);
  return patient.ok
    ? { kind: "patient", id: patientId, name: patient.data.pseudonym }
    : null;
};
