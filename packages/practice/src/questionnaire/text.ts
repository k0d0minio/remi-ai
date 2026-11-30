import type {
  MandatoryQuestionnaireField,
  QuestionnaireSection,
} from "@remi/services/shared";
import type { SaveError } from "./state";

/**
 * The texts of the questionnaire's journey (story 4, REM-156). The patient's
 * texts speak with « tu » and live in the dictionary of `apps/web`. The
 * practitioner's texts speak of the patient and live in `practitioner-text.ts`
 * (REM-218). The labels of the shared lists (diets, activity levels,
 * allergens…) come from `@remi/services/shared`, not from here.
 */
export type QuestionnaireText = {
  title: string;
  /** Shown on the first step only (REM-157). */
  intro: string;
  /** The accessible name of the progress bar. */
  progressLabel: string;
  /** Holds `{current}` and `{total}`: « Étape 2 sur 6 ». */
  step: string;
  /** Under a step that has a mandatory field: what the mark means. */
  mandatoryLegend: string;
  /** Read by a screen reader in place of the mark. */
  mandatory: string;
  optional: string;
  sections: Record<QuestionnaireSection, string>;
  previous: string;
  next: string;
  saving: string;
  /** Shown only after the server confirmed the save (REM-167). */
  saved: string;
  /** The action beside `errors.unavailable`: it sends the value again. */
  retry: string;
  /** The end screen (REM-168): ready, or the mandatory questions left. */
  end: {
    readyTitle: string;
    readyBody: string;
    /**
     * The three next steps of the care, on the ready screen. The patient's
     * screen only: the practitioner knows them.
     */
    nextSteps?: {
      title: string;
      consultation: { title: string; body: string };
      recommendations: { title: string; body: string };
      activation: { title: string; body: string };
      /**
       * Beside the consultation day. The file holds no first name of the
       * practitioner yet, so the text names no one (Jamie, 2026-11-27).
       */
      withPractitioner: string;
      closing: string;
    };
    /** The primary action of the ready screen. */
    finish: string;
    /** On the ready screen: returns to the questions. */
    edit: string;
    incompleteTitle: string;
    incompleteBody: string;
    back: string;
  };
  errors: Record<SaveError, string>;
  labels: {
    firstName: string;
    lastName: string;
    birthDate: string;
    email: string;
    phone: string;
    /** The label of each mandatory question, also the link text on the end screen. */
    mandatory: Record<MandatoryQuestionnaireField, string>;
    desiredWeight: string;
    /** The diet question (REM-162). */
    diet: string;
    /** Shown after « Autre », where it is mandatory. */
    dietNote: string;
    medications: string;
    supplements: string;
    geneticTest: string;
    otherText: string;
  };
  hints: {
    email: string;
    height: string;
    weight: string;
    desiredWeight: string;
    allergies: string;
    intolerances: string;
    otherText: string;
    medications: string;
    supplements: string;
    /** Under the practitioner's own question (REM-161). */
    practitionerQuestion: string;
  };
  /**
   * The first step (REM-158): the personal data of the sign-up, shown as
   * known. The reader opens the fields to correct it.
   */
  identity: {
    known: string;
    edit: string;
    /** In place of a value the file does not hold. */
    empty: string;
  };
  /** The diet question (REM-162). */
  diet: {
    /** Under « Aucun régime particulier » while no diet is saved. */
    proposed: string;
    /** Saves the proposed choice. Shown while no diet is saved. */
    confirm: string;
    /** After « Autre », while its note is empty: nothing is saved. */
    noteRequired: string;
  };
  /** The genetic step (`genotype-section`). */
  genetic: {
    /** Over the question (REM-166): the step is optional. */
    intro: string;
    /** The first line of a result's list: it empties the result. */
    noResult: string;
    /** Under the three lists. */
    listsNote: string;
    /**
     * The consent panel: the patient's screen only. Only the patient records
     * the genetic consent.
     */
    consent?: {
      title: string;
      intro: string;
      /** `{version}` and `{date}` of the text shown. */
      version: string;
      accept: string;
      refuse: string;
      deciding: string;
      /** After « Je refuse »: the text and « J'accepte » stay. */
      refused: string;
      /** A decision that did not save. */
      decisionFailed: string;
    };
    /**
     * In place of the consent panel, where the reader cannot give the
     * consent: the lists stay locked until the patient gives it.
     */
    locked?: string;
  };
  /** The allergy question of the questionnaire (REM-163). */
  food: {
    allergiesQuestion: string;
    allergiesHint: string;
    /** In an open sub-list: no sub-choice excludes the whole family. */
    familyRule: string;
    /** Over the stored rows that no box of the list holds. */
    alsoDeclared: string;
  };
  /** The three questions of « Santé » and their examples (REM-165). */
  health: {
    pathologies: string;
    pathologiesPlaceholder: string;
    medications: string;
    medicationsPlaceholder: string;
    supplements: string;
    supplementsPlaceholder: string;
  };
};

/** A date field (REM-159): « JJ/MM/AAAA ». */
export type DateEntryText = {
  placeholder: string;
  hint: string;
  /** A day that no calendar has, or a date left half typed. */
  invalid: string;
  /** A birth date of today or later. */
  notPast: string;
  /** A birth date of a person under 18. */
  minor: string;
  /** A consultation date before today. */
  beforeToday: string;
};

/** The phone field (REM-158): an international number with its country code. */
export type PhoneEntryText = {
  placeholder: string;
  hint: string;
};
