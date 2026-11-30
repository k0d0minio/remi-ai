import { practiceHref } from "@remi/practice/routes";
import { notFound } from "next/navigation";
import {
  consentsOf,
  getPatientQuestionnaire,
  missingQuestionnaireFields,
  patientOf,
} from "@remi/services/server";
import { todayAtPractice } from "@remi/services/shared";
import { ensureDatabase, requireActor } from "@remi/practice/host";
import {
  checkPractitionerCompletionAction,
  savePractitionerAllergensAction,
  savePractitionerAnswerAction,
  savePractitionerDietAction,
} from "../../lib/patients/questionnaire-actions";
import {
  practitionerDateText,
  practitionerPhoneText,
  practitionerQuestionnaireText,
} from "../../questionnaire/practitioner-text";
import {
  QuestionnaireFlow,
  type QuestionnaireValues,
} from "../../questionnaire/questionnaire-flow";
import { startStep } from "../../questionnaire/steps";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ section?: string | string[] }>;
};

/** A kilogram value as the field shows it: with a comma. */
const kilograms = (value: number | null) =>
  value === null ? "" : String(value).replace(".", ",");

/**
 * The patient's questionnaire, filled by the practitioner (REM-218): the same
 * steps, the same questions and the same progress bar as the patient's
 * (REM-156). Each answer saves alone into the same file, so the patient sees
 * it, and the practitioner sees the patient's.
 *
 * Two steps differ, because only the patient does them (Jamie, 2026-11-30):
 * the genetic consent (the genotypes stay locked without it) and the answer
 * to the practitioner's own question. The URL names the step, so a link opens
 * any step. « Retour au dossier » leaves at any time: every answer is already
 * saved. An admin's read-only open holds no write, so the page reads as
 * missing (D-27).
 */
const PractitionerQuestionnaire = async ({
  params,
  searchParams,
}: PageProps) => {
  ensureDatabase();
  const { id } = await params;
  const actor = await requireActor();
  const held = await patientOf(actor, id, "write");
  if (!held.ok) {
    notFound();
  }
  const patient = held.data;
  const [questionnaire, missing, consents] = await Promise.all([
    getPatientQuestionnaire(actor, patient.id),
    missingQuestionnaireFields(actor, patient.id, { today: todayAtPractice() }),
    consentsOf(actor, patient.id),
  ]);
  if (!questionnaire.ok || !missing.ok) {
    notFound();
  }
  const answers = questionnaire.data.answers;
  const { section } = await searchParams;
  const fileHref = practiceHref(`/patients/${patient.id}`);

  const values: QuestionnaireValues = {
    firstName: patient.firstName ?? "",
    lastName: patient.lastName ?? "",
    birthDate: patient.birthDate ?? "",
    email: patient.email ?? "",
    phone: patient.phone ?? "",
    sexForCalculation: answers.sexForCalculation ?? "",
    heightCm: patient.heightCm === null ? "" : String(patient.heightCm),
    weightKg: kilograms(patient.weightKg),
    activityLevel: answers.activityLevel ?? "",
    desiredWeightKg: kilograms(answers.desiredWeightKg),
    consultationReason: answers.consultationReason ?? "",
    consultationDate: answers.consultationDate ?? "",
    practitionerQuestionAnswer: answers.practitionerQuestionAnswer ?? "",
    diet: answers.diet ?? "",
    dietNote: answers.dietNote ?? "",
    pathologies: answers.pathologies ?? "",
    medications: patient.medications,
    supplements: patient.supplements,
    geneticTest: answers.geneticTest ?? "",
    geneticConsent: consents.genetic?.decision ?? null,
    apoe: answers.apoe ?? "",
    dio2: answers.dio2 ?? "",
    amy1a: answers.amy1a ?? "",
    noKnownAllergies: answers.noKnownAllergies,
    noKnownIntolerances: answers.noKnownIntolerances,
    allergens: questionnaire.data.allergens,
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <QuestionnaireFlow
        locale="fr"
        text={practitionerQuestionnaireText}
        dateText={practitionerDateText}
        phoneText={practitionerPhoneText}
        saves={{
          saveAnswer: savePractitionerAnswerAction.bind(null, patient.id),
          saveDiet: savePractitionerDietAction.bind(null, patient.id),
          saveAllergens: savePractitionerAllergensAction.bind(null, patient.id),
          checkCompletion: checkPractitionerCompletionAction.bind(
            null,
            patient.id,
          ),
        }}
        values={values}
        practitionerQuestion={null}
        geneticConsent={null}
        initialMissing={missing.data}
        initialStep={startStep(section, null, missing.data)}
        finishHref={fileHref}
        exit={{ href: fileHref, label: "Retour au dossier" }}
      />
    </div>
  );
};

export default PractitionerQuestionnaire;
