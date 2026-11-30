"use server";

import { patientOf, type Operator } from "@remi/services/server";
import { audit, requireActor, requireOperator } from "@remi/practice/host";
import type { SaveResult } from "../../questionnaire/state";
import {
  allergenAnswerOf,
  answerInput,
  dietInput,
  isAllergenKind,
  settleQuestionnaire,
  writeQuestionnaireAllergens,
  writeQuestionnaireAnswer,
  writeQuestionnaireDiet,
  type QuestionnaireWriter,
} from "../../questionnaire/writes";

/**
 * The practitioner's questionnaire saves (REM-218). The page binds the file's
 * id as the first argument, but the id still comes from the browser: each
 * action checks the session and that the practitioner holds the file, as
 * every action of the file does (D-27). An admin's read-only open holds no
 * write, so it reads as missing. The rules of each answer are the patient's
 * (`questionnaire/writes`), so an answer reads the same on both sides.
 */

const invalid: SaveResult = { ok: false, error: "invalid" };
/** Another practitioner's file reads as missing: the save does not reach it. */
const unavailable: SaveResult = { ok: false, error: "unavailable" };

type Held = { operator: Operator; writer: QuestionnaireWriter; label: string };

/** The writer of the signed-in practitioner on a file they hold, or null. */
const heldFile = async (patientId: unknown): Promise<Held | null> => {
  if (typeof patientId !== "string") {
    return null;
  }
  const operator = await requireOperator();
  const actor = await requireActor();
  const held = await patientOf(actor, patientId, "write");
  if (!held.ok) {
    return null;
  }
  return {
    operator,
    label: held.data.pseudonym,
    writer: {
      actor,
      patientId,
      auditActor: {
        id: operator.id,
        email: operator.email,
        name: operator.name,
      },
    },
  };
};

/**
 * The audit line of a saved answer: the field's name only. The trail holds
 * no health value (Jamie, 2026-11-03).
 */
const recordSave = async (held: Held, result: SaveResult, field: string) => {
  if (result.ok) {
    await audit(held.operator, "patient.updated", {
      type: "patient",
      id: held.writer.patientId,
      label: held.label,
      detail: `champs : ${field}`,
    });
  }
  return result;
};

/** Saves one answer of the patient's questionnaire. `""` clears it. */
export const savePractitionerAnswerAction = async (
  patientId: string,
  field: string,
  value: string,
): Promise<SaveResult> => {
  const input = answerInput(field, value);
  if (!input) {
    return invalid;
  }
  const held = await heldFile(patientId);
  if (!held) {
    return unavailable;
  }
  return recordSave(
    held,
    await writeQuestionnaireAnswer(held.writer, input.field, input.value),
    input.field,
  );
};

/** Saves the diet and its note in one write (REM-162). */
export const savePractitionerDietAction = async (
  patientId: string,
  diet: string,
  note: string,
): Promise<SaveResult> => {
  const input = dietInput(diet, note);
  if (!input.ok) {
    return { ok: false, error: input.error };
  }
  const held = await heldFile(patientId);
  if (!held) {
    return unavailable;
  }
  return recordSave(
    held,
    await writeQuestionnaireDiet(held.writer, input.diet, input.dietNote),
    "diet",
  );
};

/** Saves the whole answer to one allergen list. */
export const savePractitionerAllergensAction = async (
  patientId: string,
  kind: string,
  answer: unknown,
): Promise<SaveResult> => {
  const parsed = allergenAnswerOf(answer);
  if (!isAllergenKind(kind) || !parsed) {
    return invalid;
  }
  const held = await heldFile(patientId);
  if (!held) {
    return unavailable;
  }
  return recordSave(
    held,
    await writeQuestionnaireAllergens(held.writer, kind, parsed),
    kind,
  );
};

/** The end screen's check (REM-168): reads the file again, writes no answer. */
export const checkPractitionerCompletionAction = async (
  patientId: string,
): Promise<SaveResult> => {
  const held = await heldFile(patientId);
  return held ? settleQuestionnaire(held.writer) : unavailable;
};
